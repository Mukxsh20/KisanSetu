const Order = require('../models/Order');
const Listing = require('../models/Listing');
const Farmer = require('../models/Farmer');
const Consumer = require('../models/Consumer');

// POST /api/orders (Buyer / Consumer only)
const createOrder = async (req, res) => {
  try {
    const buyerId = req.user._id;
    const { listingId, quantityKg, deliveryAddress, paymentMethod } = req.body;

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ success: false, message: 'Produce listing not found' });
    }

    if (listing.status === 'sold_out' || listing.quantityKg <= 0) {
      return res.status(400).json({
        success: false,
        message: 'This produce listing is currently sold out.',
      });
    }

    const orderQty = parseFloat(quantityKg);
    if (orderQty > listing.quantityKg) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity (${orderQty} kg) exceeds available stock (${listing.quantityKg} kg).`,
      });
    }

    const agreedPrice = listing.pricePerKg;
    const totalAmount = agreedPrice * orderQty;

    // Create Order with initial timeline event
    const order = await Order.create({
      listingId: listing._id,
      buyerId,
      farmerId: listing.farmerId,
      quantityKg: orderQty,
      agreedPrice,
      totalAmount,
      status: 'pending',
      timeline: [
        {
          status: 'pending',
          timestamp: new Date(),
          note: `Order placed for ${orderQty}kg of ${listing.crop} at ₹${agreedPrice}/kg. Direct payment mode: ${paymentMethod || 'UPI/Online'}.`,
          updatedBy: 'Buyer',
        },
      ],
      deliveryAddress,
      paymentStatus: 'pending',
      paymentMethod: paymentMethod || 'Direct UPI Transfer',
    });

    // Update listing inventory stock
    listing.quantityKg -= orderQty;
    if (listing.quantityKg <= 0) {
      listing.quantityKg = 0;
      listing.status = 'sold_out';
    }
    await listing.save();

    const populatedOrder = await Order.findById(order._id)
      .populate('listingId')
      .populate('buyerId', 'username name phone location')
      .populate('farmerId', 'username name phone location verified');

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully! The farmer has been notified.',
      order: populatedOrder,
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to place order',
      error: error.message,
    });
  }
};

// GET /api/orders/mine (Role-aware: Farmer sees sales, Buyer/Consumer sees purchases, Admin sees all)
const getMyOrders = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    let filter = {};
    if (req.user.role === 'farmer') {
      filter.farmerId = req.user._id;
    } else if (req.user.role === 'buyer' || req.user.role === 'consumer') {
      filter.buyerId = req.user._id;
    } // Admin sees all

    if (status && status !== 'all') {
      filter.status = status;
    }

    const totalCount = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .populate('listingId')
      .populate('buyerId', 'username name phone location')
      .populate('farmerId', 'username name phone location verified')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    return res.status(200).json({
      success: true,
      count: orders.length,
      totalCount,
      totalPages: Math.ceil(totalCount / limitNum) || 1,
      currentPage: pageNum,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: error.message,
    });
  }
};

// GET /api/orders/:id
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('listingId')
      .populate('buyerId', 'username name phone location')
      .populate('farmerId', 'username name phone location verified farmerDetails');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Authorization check
    const isBuyer = order.buyerId?._id?.toString() === req.user._id.toString();
    const isFarmer = order.farmerId?._id?.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isBuyer && !isFarmer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to view this order.',
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error fetching order details',
      error: error.message,
    });
  }
};

// PATCH /api/orders/:id/status (Farmer or Admin only)
const updateOrderStatus = async (req, res) => {
  try {
    const { status, note, paymentStatus } = req.body;
    const order = await Order.findById(req.params.id).populate('listingId');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Role check: Only farmer of this order or admin
    const isFarmer = order.farmerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isFarmer && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'Only the seller farmer or an administrator can update the order status.',
      });
    }

    const previousStatus = order.status;
    order.status = status;

    if (paymentStatus) {
      order.paymentStatus = paymentStatus;
    } else if (status === 'delivered') {
      order.paymentStatus = 'paid';
    }

    // Handle inventory restoration if cancelled
    if (status === 'cancelled' && previousStatus !== 'cancelled') {
      if (order.listingId) {
        await Listing.findByIdAndUpdate(order.listingId._id, {
          $inc: { quantityKg: order.quantityKg },
          $set: { status: 'available' },
        });
      }
    }

    // Append to timeline
    const statusNotes = {
      pending: 'Order marked as pending review.',
      confirmed: 'Farmer confirmed order and is preparing produce for dispatch.',
      in_transit: 'Produce has been dispatched with direct logistics.',
      delivered: 'Produce delivered successfully to buyer.',
      cancelled: 'Order was cancelled.',
    };

    order.timeline.push({
      status,
      timestamp: new Date(),
      note: note || statusNotes[status] || `Status updated to ${status}`,
      updatedBy: req.user.role === 'farmer' ? 'Farmer' : 'Admin',
    });

    await order.save();

    const populatedOrder = await Order.findById(order._id)
      .populate('listingId')
      .populate('buyerId', 'username name phone location')
      .populate('farmerId', 'username name phone location verified');

    return res.status(200).json({
      success: true,
      message: `Order status updated to ${status.replace('_', ' ')}!`,
      order: populatedOrder,
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: error.message,
    });
  }
};

// GET /api/orders/farmer/earnings
const getFarmerEarnings = async (req, res) => {
  try {
    const farmerId = req.user._id;

    const orders = await Order.find({ farmerId }).populate('listingId', 'crop variety');

    let totalGMV = 0;
    let completedGMV = 0;
    let totalDelivered = 0;
    let totalPending = 0;
    let totalInTransit = 0;

    const cropSales = {};

    orders.forEach((order) => {
      totalGMV += order.totalAmount;
      if (order.status === 'delivered') {
        completedGMV += order.totalAmount;
        totalDelivered++;
      } else if (order.status === 'pending') {
        totalPending++;
      } else if (order.status === 'in_transit' || order.status === 'confirmed') {
        totalInTransit++;
      }

      const cropName = order.listingId?.crop || 'Produce';
      cropSales[cropName] = (cropSales[cropName] || 0) + order.totalAmount;
    });

    const cropBreakdown = Object.keys(cropSales).map((crop) => ({
      crop,
      revenue: cropSales[crop],
    }));

    return res.status(200).json({
      success: true,
      summary: {
        totalGMV,
        completedGMV,
        totalOrders: orders.length,
        totalDelivered,
        totalPending,
        totalInTransit,
        cropBreakdown,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error computing earnings summary',
    });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  getFarmerEarnings,
};
