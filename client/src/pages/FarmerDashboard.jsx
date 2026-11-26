import React, { useState, useEffect } from 'react';
import {
  Sprout,
  Package,
  PlusCircle,
  Clock,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Trash2,
  Truck,
  DollarSign,
  Calendar,
  Layers,
  Loader2,
  Upload,
  ShoppingBag,
  Banknote,
  ShieldCheck,
  X,
  Phone,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { listingsApi, ordersApi, trendsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import StatusBadge from '../components/StatusBadge';
import Toast from '../components/Toast';

export default function FarmerDashboard() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('listings'); // 'listings' | 'orders' | 'earnings'

  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Add Listing Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [newListing, setNewListing] = useState({
    crop: 'Tomato',
    variety: 'Desi Hybrid',
    category: 'Vegetables',
    quantityKg: 500,
    pricePerKg: 35,
    harvestDate: new Date().toISOString().split('T')[0],
    farmingType: user?.farmerDetails?.farmingType || 'Organic',
    description: '',
    village: user?.location?.village || '',
    district: user?.location?.district || 'Pune',
    state: user?.location?.state || 'Maharashtra',
  });
  const [selectedImageFile, setSelectedImageFile] = useState(null);
  const [benchmarkAdvisory, setBenchmarkAdvisory] = useState(null);

  const [statusNote, setStatusNote] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [listingsRes, ordersRes, earningsRes] = await Promise.all([
        listingsApi.getMyListings(),
        ordersApi.getMyOrders(),
        ordersApi.getFarmerEarnings(),
      ]);

      if (listingsRes.data?.success) setListings(listingsRes.data.listings || []);
      if (ordersRes.data?.success) setOrders(ordersRes.data.orders || []);
      if (earningsRes.data?.success) setEarnings(earningsRes.data.summary || null);
    } catch (err) {
      console.error('Error loading farmer dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Check fair-price benchmark as farmer edits price/crop
  useEffect(() => {
    const checkBenchmark = async () => {
      try {
        const res = await trendsApi.getPriceTrends(newListing.crop, newListing.district);
        if (res.data?.success) {
          const bench = res.data.benchmarkPrice;
          const floor = res.data.fairPriceFloor;
          const isDistress = Number(newListing.pricePerKg) < floor;
          setBenchmarkAdvisory({
            benchmark: bench,
            floor,
            isDistress,
          });
        }
      } catch (err) {
        // Ignore in modal check
      }
    };
    if (newListing.crop && newListing.district) {
      checkBenchmark();
    }
  }, [newListing.crop, newListing.district, newListing.pricePerKg]);

  const handleCreateListing = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const formData = new FormData();
      Object.keys(newListing).forEach((key) => {
        formData.append(key, newListing[key]);
      });

      if (selectedImageFile) {
        formData.append('images', selectedImageFile);
      }

      const res = await listingsApi.createListing(formData);
      if (res.data?.success) {
        setToast({
          type: res.data.fairPriceAlert ? 'info' : 'success',
          title: 'Produce Listed Successfully',
          message: res.data.message || 'Your fresh produce crate is now live in the Mandi marketplace.',
        });
        setModalOpen(false);
        setSelectedImageFile(null);
        loadData();
      }
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Listing Failed',
        message: err.response?.data?.message || 'Failed to create listing. Please check input fields.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteListing = async (id) => {
    if (!window.confirm('Are you sure you want to remove this produce listing?')) return;
    try {
      const res = await listingsApi.deleteListing(id);
      if (res.data?.success) {
        setToast({ type: 'success', title: 'Listing Removed', message: 'Produce listing deleted from marketplace.' });
        loadData();
      }
    } catch (err) {
      setToast({ type: 'error', title: 'Error', message: 'Failed to delete listing.' });
    }
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    try {
      const res = await ordersApi.updateStatus(orderId, {
        status: newStatus,
        note: statusNote || undefined,
      });
      if (res.data?.success) {
        setToast({
          type: 'success',
          title: 'Order Status Updated',
          message: `Order marked as ${newStatus.replace('_', ' ')}.`,
        });
        setStatusNote('');
        loadData();
      }
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Update Failed',
        message: err.response?.data?.message || 'Failed to update order status',
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Toast Feedback */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Header & Farmer Profile Summary */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-2 border-b-2 border-[#2A1F16]/15">
        <div>
          <span className="stamp-paddy font-bold mb-1 inline-block">
            Farmer Operations Hub
          </span>
          <div className="flex items-center gap-2.5 mt-1 flex-wrap">
            <h1 className="text-3xl sm:text-4xl font-display font-black text-[#2A1F16]">
              Farmer Studio & Operations
            </h1>
            <StatusBadge type="kyc" status={user?.verified} />
          </div>
          <p className="text-sm text-[#4E3C2D] mt-1 font-medium">
            Welcome, <strong className="text-[#2A1F16] font-bold">{user?.name}</strong>{' '}
            {user?.username && <span className="text-[#3E6B2E] font-bold font-mono">(@{user.username})</span>} •{' '}
            {user?.location?.district || 'Pune'}, {user?.location?.state || 'Maharashtra'}{' '}
            ({user?.farmerDetails?.farmSizeAcres || 5} Acres Farm) • Manage produce listings, incoming buyer orders, and harvest earnings
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="btn-mandi-primary text-sm font-black py-2.5 px-5 shadow-hard flex items-center gap-2 cursor-pointer self-stretch sm:self-auto justify-center"
        >
          <PlusCircle className="w-5 h-5 text-[#2A1F16]" />
          <span>Add New Produce Listing</span>
        </button>
      </div>

      {/* STATS TILES (4-Grid Synchronized with Buyer Dashboard) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Total Gross Revenue</span>
            <Banknote className="w-5 h-5 text-[#3E6B2E]" />
          </div>
          <p className="text-3xl font-display font-black text-[#3E6B2E]">
            ₹{earnings?.totalGMV?.toLocaleString('en-IN') || 0}
          </p>
          <p className="text-xs text-[#4E3C2D] font-medium">
            ₹{earnings?.completedGMV?.toLocaleString('en-IN') || 0} settled directly to UPI
          </p>
        </div>

        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Incoming Orders</span>
            <Clock className="w-5 h-5 text-[#E9A319]" />
          </div>
          <p className="text-3xl font-display font-black text-[#2A1F16]">
            {earnings?.totalPending || 0}
          </p>
          <p className="text-xs text-[#4E3C2D] font-medium">Awaiting your dispatch confirmation</p>
        </div>

        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>In Transit Logistics</span>
            <Truck className="w-5 h-5 text-[#B87B08]" />
          </div>
          <p className="text-3xl font-display font-black text-[#2A1F16]">
            {earnings?.totalInTransit || 0}
          </p>
          <p className="text-xs text-[#4E3C2D] font-medium">Out for direct doorstep delivery</p>
        </div>

        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Live Produce Listings</span>
            <Package className="w-5 h-5 text-[#3E6B2E]" />
          </div>
          <p className="text-3xl font-display font-black text-[#2A1F16]">{listings.length}</p>
          <p className="text-xs text-[#4E3C2D] font-medium">Active in marketplace search</p>
        </div>
      </div>

      {/* DASHBOARD TABS (Synchronized with Buyer Dashboard) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('listings')}
          className={`min-h-[40px] px-4 py-2 rounded text-xs font-bold transition-all border-2 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'listings'
              ? 'bg-[#2A1F16] text-[#FDFBF7] border-[#2A1F16] shadow-hard-sm'
              : 'bg-[#FDFBF7] text-[#2A1F16] border-[#2A1F16]/30 hover:bg-[#F6EEDC]'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>My Produce Listings ({listings.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('orders')}
          className={`min-h-[40px] px-4 py-2 rounded text-xs font-bold transition-all border-2 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'orders'
              ? 'bg-[#2A1F16] text-[#FDFBF7] border-[#2A1F16] shadow-hard-sm'
              : 'bg-[#FDFBF7] text-[#2A1F16] border-[#2A1F16]/30 hover:bg-[#F6EEDC]'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>Incoming Buyer Orders ({orders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('earnings')}
          className={`min-h-[40px] px-4 py-2 rounded text-xs font-bold transition-all border-2 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'earnings'
              ? 'bg-[#2A1F16] text-[#FDFBF7] border-[#2A1F16] shadow-hard-sm'
              : 'bg-[#FDFBF7] text-[#2A1F16] border-[#2A1F16]/30 hover:bg-[#F6EEDC]'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Sales & Revenue Analytics</span>
        </button>
      </div>

      {/* TAB CONTENT 1: MY LISTINGS */}
      {activeTab === 'listings' && (
        <div className="space-y-4">
          {listings.length === 0 ? (
            <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-12 text-center max-w-md mx-auto space-y-4 rounded-md shadow-hard">
              <Sprout className="w-12 h-12 text-[#3E6B2E] mx-auto" />
              <h3 className="font-display text-xl font-bold text-[#2A1F16]">No Produce Listed Yet</h3>
              <p className="text-sm text-[#4E3C2D]">
                List your harvest directly to start receiving orders from consumers and retail buyers with zero middlemen cut.
              </p>
              <button
                onClick={() => setModalOpen(true)}
                className="btn-mandi-primary text-sm py-2 px-5 inline-flex"
              >
                Create First Produce Listing
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {listings.map((l) => (
                <div
                  key={l._id}
                  className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-5 space-y-4 rounded-md shadow-hard flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display font-bold text-xl text-[#2A1F16] leading-tight">
                          {l.crop}
                        </h3>
                        <p className="text-sm text-[#3E6B2E] font-bold mt-0.5">
                          {l.variety || 'Desi Grade A'}
                        </p>
                      </div>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded font-bold uppercase border ${
                          l.status === 'available'
                            ? 'bg-[#E9F2E4] text-[#3E6B2E] border-[#3E6B2E]'
                            : 'bg-[#F9E7E4] text-[#C23B22] border-[#C23B22]'
                        }`}
                      >
                        {l.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs py-3 my-3 bg-[#F6EEDC] rounded-md px-3.5 border-2 border-[#2A1F16] shadow-hard-sm">
                      <div>
                        <span className="text-[#7A6652] block font-bold uppercase tracking-wider text-[10px]">Direct Price</span>
                        <strong className="text-[#2A1F16] font-mono font-black text-base">₹{l.pricePerKg}/kg</strong>
                      </div>
                      <div>
                        <span className="text-[#7A6652] block font-bold uppercase tracking-wider text-[10px]">Stock Left</span>
                        <strong className="text-[#2A1F16] font-mono font-bold text-base">{l.quantityKg} kg</strong>
                      </div>
                    </div>

                    {l.flagged && (
                      <div className="p-3 rounded-md bg-[#F9E7E4] border-2 border-[#C23B22] text-xs text-[#C23B22] flex items-start gap-2 mb-2 font-semibold">
                        <AlertTriangle className="w-4 h-4 text-[#C23B22] shrink-0 mt-0.5" />
                        <span>{l.flagReason}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t-2 border-[#2A1F16]/15 flex items-center justify-between text-xs">
                    <span className="text-[#4E3C2D] font-mono font-bold">
                      Orders: <strong className="text-[#2A1F16]">{l.orderStats?.totalOrders || 0}</strong>
                    </span>

                    <button
                      onClick={() => handleDeleteListing(l._id)}
                      className="btn-mandi-outline min-h-[36px] h-9 px-3 text-xs text-[#C23B22] hover:bg-[#F9E7E4] font-bold"
                      title="Delete Produce Listing"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 2: INCOMING ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-12 text-center max-w-md mx-auto space-y-4 rounded-md shadow-hard">
              <Clock className="w-12 h-12 text-[#7A6652] mx-auto" />
              <h3 className="font-display text-xl font-bold text-[#2A1F16]">No Orders Received Yet</h3>
              <p className="text-sm text-[#4E3C2D]">
                When buyers place orders for your produce, they will appear here with delivery details and instant status progression.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {orders.map((order) => (
                <div
                  key={order._id}
                  className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-6 space-y-5 rounded-md shadow-hard"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-[#2A1F16]/15">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-display font-bold text-[#2A1F16] text-lg sm:text-xl">
                          {order.listingId?.crop} ({order.listingId?.variety || 'Produce'})
                        </h4>
                        <StatusBadge type="order" status={order.status} />
                        <StatusBadge type="payment" status={order.paymentStatus} />
                      </div>
                      <p className="text-xs text-[#7A6652] mt-1 font-mono font-medium">
                        Order #{order._id.slice(-6).toUpperCase()} • Placed on{' '}
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="font-display text-2xl sm:text-3xl font-black text-[#2A1F16]">
                        ₹{order.totalAmount}
                      </p>
                      <p className="text-sm text-[#4E3C2D] font-mono font-bold">
                        {order.quantityKg} kg @ ₹{order.agreedPrice}/kg
                      </p>
                    </div>
                  </div>

                  {/* Buyer & Delivery Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F6EEDC] p-4 rounded-md border-2 border-[#2A1F16] shadow-hard-sm text-[#2A1F16]">
                    <div>
                      <p className="text-[#7A6652] font-bold mb-0.5 font-mono uppercase tracking-wider">Buyer Contact</p>
                      <p className="font-bold text-[#2A1F16] text-sm">{order.buyerId?.name || 'Verified Buyer'}</p>
                      <p className="text-[#4E3C2D] mt-0.5 font-medium">
                        📞 {order.deliveryAddress?.contactPhone || order.buyerId?.phone || '9876543210'}
                      </p>
                    </div>
                    <div>
                      <p className="text-[#7A6652] font-bold mb-0.5 font-mono uppercase tracking-wider">Delivery Destination</p>
                      <p className="text-[#2A1F16] font-medium">
                        {order.deliveryAddress?.street}, {order.deliveryAddress?.district},{' '}
                        {order.deliveryAddress?.state} - {order.deliveryAddress?.pincode}
                      </p>
                      <p className="text-[#3E6B2E] mt-1 font-bold">Payment Method: {order.paymentMethod}</p>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="text-xs text-[#4E3C2D] font-medium">
                      Latest Timeline:{' '}
                      <em className="text-[#2A1F16] font-semibold">
                        {order.timeline?.[order.timeline.length - 1]?.note || 'Order recorded in mandi'}
                      </em>
                    </div>

                    <div className="flex items-center gap-2">
                      {order.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleUpdateOrderStatus(order._id, 'confirmed')}
                            className="btn-mandi-primary min-h-[40px] text-xs px-4"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[#2A1F16]" />
                            <span>Confirm Order</span>
                          </button>
                          <button
                            onClick={() => handleUpdateOrderStatus(order._id, 'cancelled')}
                            className="btn-mandi-outline min-h-[40px] text-xs px-3 text-[#C23B22] hover:bg-[#F9E7E4]"
                          >
                            Decline
                          </button>
                        </>
                      )}

                      {order.status === 'confirmed' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(order._id, 'in_transit')}
                          className="btn-mandi-primary min-h-[40px] text-xs px-4 bg-[#E9A319]"
                        >
                          <Truck className="w-4 h-4 text-[#2A1F16]" />
                          <span>Dispatch / Mark In-Transit</span>
                        </button>
                      )}

                      {order.status === 'in_transit' && (
                        <button
                          onClick={() => handleUpdateOrderStatus(order._id, 'delivered')}
                          className="btn-mandi-primary min-h-[40px] text-xs px-4 bg-[#3E6B2E] text-[#FDFBF7]"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#FDFBF7]" />
                          <span>Confirm Delivered & Settle</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT 3: SALES & REVENUE ANALYTICS */}
      {activeTab === 'earnings' && (
        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-6 space-y-6 rounded-md shadow-hard">
          <div>
            <h3 className="font-display font-bold text-xl text-[#2A1F16]">Crop-wise Sales Revenue</h3>
            <p className="text-xs text-[#7A6652] font-mono font-medium">
              Direct gross merchandise value generated through KisanSetu
            </p>
          </div>

          {earnings?.cropBreakdown?.length > 0 ? (
            <div className="h-72 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={earnings.cropBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EADDC3" vertical={false} />
                  <XAxis dataKey="crop" stroke="#2A1F16" fontSize={12} fontWeight={600} />
                  <YAxis
                    stroke="#2A1F16"
                    fontSize={12}
                    fontWeight={600}
                    tickFormatter={(v) => `₹${v}`}
                  />
                  <Tooltip
                    formatter={(val) => [`₹${val}`, 'Gross Revenue']}
                    contentStyle={{
                      backgroundColor: '#FDFBF7',
                      borderColor: '#2A1F16',
                      borderWidth: '2px',
                      borderRadius: '6px',
                      color: '#2A1F16',
                      boxShadow: '4px 4px 0px #2A1F16',
                      fontSize: '12px',
                      fontWeight: 'bold',
                    }}
                  />
                  <Bar dataKey="revenue" fill="#3E6B2E" stroke="#2A1F16" strokeWidth={2} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="py-12 text-center text-sm text-[#7A6652] font-medium bg-[#F6EEDC] rounded-md border-2 border-[#2A1F16]">
              No completed sales records yet. Completed orders will populate this analytics chart.
            </div>
          )}
        </div>
      )}

      {/* ADD LISTING MODAL WITH MULTER IMAGE UPLOAD & ML FAIR PRICE ADVISORY */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2A1F16]/40 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-[#FDFBF7] max-w-xl w-full p-6 sm:p-8 border-3 border-[#2A1F16] rounded-md shadow-hard-xl relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#2A1F16]/20">
              <h3 className="font-display font-black text-2xl text-[#2A1F16] flex items-center gap-2">
                <Sprout className="w-6 h-6 text-[#3E6B2E]" />
                <span>List New Farm Produce</span>
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded bg-[#F6EEDC] border-2 border-[#2A1F16] text-[#2A1F16] hover:bg-[#EFE2CC] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateListing} className="space-y-4 pt-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2A1F16] mb-1 font-mono uppercase tracking-wider">
                    Crop Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Tomato, Wheat, Onion"
                    value={newListing.crop}
                    onChange={(e) => setNewListing({ ...newListing, crop: e.target.value })}
                    className="input-mandi w-full text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2A1F16] mb-1 font-mono uppercase tracking-wider">
                    Variety / Seed Type
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sharbati Gold, Desi Red"
                    value={newListing.variety}
                    onChange={(e) => setNewListing({ ...newListing, variety: e.target.value })}
                    className="input-mandi w-full text-sm font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2A1F16] mb-1 font-mono uppercase tracking-wider">
                    Category
                  </label>
                  <select
                    value={newListing.category}
                    onChange={(e) => setNewListing({ ...newListing, category: e.target.value })}
                    className="input-mandi w-full text-sm font-bold bg-[#FDFBF7]"
                  >
                    <option value="Vegetables">Vegetables</option>
                    <option value="Grains">Grains</option>
                    <option value="Fruits">Fruits</option>
                    <option value="Pulses">Pulses</option>
                    <option value="Spices">Spices</option>
                    <option value="Oilseeds">Oilseeds</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2A1F16] mb-1 font-mono uppercase tracking-wider">
                    Quantity (kg)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newListing.quantityKg}
                    onChange={(e) =>
                      setNewListing({ ...newListing, quantityKg: e.target.value })
                    }
                    className="input-mandi w-full text-sm font-bold font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2A1F16] mb-1 font-mono uppercase tracking-wider">
                    Direct Rate (₹/kg)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newListing.pricePerKg}
                    onChange={(e) =>
                      setNewListing({ ...newListing, pricePerKg: e.target.value })
                    }
                    className="input-mandi w-full text-sm font-black font-mono text-[#3E6B2E]"
                  />
                </div>
              </div>

              {/* Live Fair-Price Advisory Widget */}
              {benchmarkAdvisory && (
                <div
                  className={`p-3.5 rounded-md text-xs border-2 shadow-hard-sm flex items-start gap-2.5 ${
                    benchmarkAdvisory.isDistress
                      ? 'bg-[#F9E7E4] border-[#C23B22] text-[#C23B22]'
                      : 'bg-[#E9F2E4] border-[#3E6B2E] text-[#3E6B2E]'
                  }`}
                >
                  {benchmarkAdvisory.isDistress ? (
                    <AlertTriangle className="w-5 h-5 text-[#C23B22] shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5 text-[#3E6B2E] shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-black text-sm">
                      District Mandi Benchmark: ₹{benchmarkAdvisory.benchmark}/kg (Fair Floor: ₹
                      {benchmarkAdvisory.floor}/kg)
                    </p>
                    {benchmarkAdvisory.isDistress ? (
                      <p className="text-xs mt-1 font-semibold">
                        ⚠️ Warning: Your price of ₹{newListing.pricePerKg}/kg is &gt;30% below average. This listing will be flagged for distress-sale review to protect fair compensation.
                      </p>
                    ) : (
                      <p className="text-xs mt-1 font-semibold">
                        ✓ Excellent! Your price is in a fair, remunerative market corridor.
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#2A1F16] mb-1 font-mono uppercase tracking-wider">
                    Harvest Date
                  </label>
                  <input
                    type="date"
                    required
                    value={newListing.harvestDate}
                    onChange={(e) =>
                      setNewListing({ ...newListing, harvestDate: e.target.value })
                    }
                    className="input-mandi w-full text-sm font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#2A1F16] mb-1 font-mono uppercase tracking-wider">
                    Farming Method
                  </label>
                  <select
                    value={newListing.farmingType}
                    onChange={(e) =>
                      setNewListing({ ...newListing, farmingType: e.target.value })
                    }
                    className="input-mandi w-full text-sm font-bold bg-[#FDFBF7]"
                  >
                    <option value="Organic">Organic</option>
                    <option value="Natural">Natural (ZBNF)</option>
                    <option value="Conventional">Conventional</option>
                  </select>
                </div>
              </div>

              {/* Multer Photo Upload */}
              <div>
                <label className="block text-xs font-bold text-[#2A1F16] mb-1 flex items-center gap-1 font-mono uppercase tracking-wider">
                  <Upload className="w-4 h-4 text-[#3E6B2E]" />
                  <span>Upload Produce Photograph (JPEG/PNG/WebP, max 5MB)</span>
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setSelectedImageFile(e.target.files[0])}
                  className="input-mandi w-full text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded file:border-2 file:border-[#2A1F16] file:text-xs file:font-bold file:bg-[#E9A319] file:text-[#2A1F16] hover:file:bg-[#D49110] cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#2A1F16] mb-1 font-mono uppercase tracking-wider">
                  Harvest Description & Quality Highlights
                </label>
                <textarea
                  rows="2"
                  placeholder="Describe freshness, packaging crates, moisture content, etc."
                  value={newListing.description}
                  onChange={(e) =>
                    setNewListing({ ...newListing, description: e.target.value })
                  }
                  className="input-mandi w-full text-sm font-medium"
                />
              </div>

              <div className="pt-4 border-t-2 border-[#2A1F16]/20 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-mandi-outline min-h-[44px] h-11 px-4 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-mandi-primary min-h-[44px] h-11 px-6 text-sm font-black shadow-hard"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#2A1F16]" />
                      <span>Publishing Produce...</span>
                    </>
                  ) : (
                    <span>Publish Produce Listing</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
