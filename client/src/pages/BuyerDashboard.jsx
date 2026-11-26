import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  Clock,
  Truck,
  CheckCircle2,
  Package,
  Calendar,
  MapPin,
  RefreshCw,
  Phone,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Loader2,
} from 'lucide-react';
import { ordersApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function BuyerDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');

  const fetchOrders = async () => {
    try {
      const res = await ordersApi.getMyOrders({ status: filterStatus !== 'all' ? filterStatus : undefined });
      if (res.data.success) {
        setOrders(res.data.orders);
      }
    } catch (err) {
      console.error('Error fetching buyer orders:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [filterStatus]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const totalSpent = orders.reduce((sum, o) => sum + (o.status !== 'cancelled' ? o.totalAmount : 0), 0);
  const activeOrders = orders.filter((o) => ['pending', 'confirmed', 'in_transit'].includes(o.status));
  const deliveredOrders = orders.filter((o) => o.status === 'delivered');

  const getStepIndex = (status) => {
    switch (status) {
      case 'pending':
        return 0;
      case 'confirmed':
        return 1;
      case 'in_transit':
        return 2;
      case 'delivered':
        return 3;
      default:
        return -1;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="stamp-soil font-bold mb-1 inline-block">
            Direct Mandi Logistics
          </span>
          <h1 className="text-3xl sm:text-4xl font-display font-black text-soil flex items-center gap-2 mt-1">
            <ShoppingBag className="w-8 h-8 text-paddy" />
            <span>Buyer Order Tracking</span>
          </h1>
          <p className="text-sm text-soil-muted mt-1">
            Welcome, <strong className="text-soil">{user?.name}</strong>{' '}
            {user?.username && <span className="text-paddy">(@{user.username})</span>} • Real-time farm-gate dispatch milestone updates and purchase order records
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            className="btn-mandi-secondary min-h-[40px] text-xs py-2 px-3.5 font-bold cursor-pointer"
            title="Refresh order statuses"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Live Sync</span>
          </button>

          <Link to="/listings" className="btn-mandi-primary min-h-[40px] text-xs py-2 px-5 font-bold shadow-hard-sm">
            <span>Browse More Produce</span>
            <ArrowRight className="w-4 h-4 text-[#2A1F16]" />
          </Link>
        </div>
      </div>

      {/* STATS TILES */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Total Purchases</span>
            <Package className="w-5 h-5 text-[#3E6B2E]" />
          </div>
          <p className="text-3xl font-display font-black text-[#2A1F16]">{orders.length}</p>
          <p className="text-xs text-[#7A6652]">Orders placed across India</p>
        </div>

        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Active Deliveries</span>
            <Truck className="w-5 h-5 text-[#E9A319]" />
          </div>
          <p className="text-3xl font-display font-black text-[#2A1F16]">
            {activeOrders.length}
          </p>
          <p className="text-xs text-[#7A6652]">In preparation or transit</p>
        </div>

        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Delivered Farm-Fresh</span>
            <CheckCircle2 className="w-5 h-5 text-[#3E6B2E]" />
          </div>
          <p className="text-3xl font-display font-black text-[#3E6B2E]">{deliveredOrders.length}</p>
          <p className="text-xs text-[#7A6652]">Directly to doorstep</p>
        </div>

        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Total Spend</span>
            <CreditCard className="w-5 h-5 text-[#B87B08]" />
          </div>
          <p className="text-3xl font-display font-black text-[#2A1F16]">
            ₹{totalSpent.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-[#3E6B2E] font-bold">Saved ~25% vs supermarket middlemen</p>
        </div>
      </div>

      {/* FILTER PILLS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['all', 'pending', 'confirmed', 'in_transit', 'delivered', 'cancelled'].map((st) => (
          <button
            key={st}
            onClick={() => setFilterStatus(st)}
            className={`min-h-[38px] px-4 py-1.5 rounded text-xs font-bold capitalize whitespace-nowrap transition-all border-2 cursor-pointer ${filterStatus === st
                ? 'bg-[#2A1F16] text-[#FDFBF7] border-[#2A1F16] shadow-hard-sm'
                : 'bg-[#FDFBF7] text-[#2A1F16] border-[#2A1F16]/30 hover:bg-[#F6EEDC]'
              }`}
          >
            {st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {/* ORDERS LIST & PROGRESS TIMELINE */}
      {loading ? (
        <div className="min-h-[400px] flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-[#2A1F16] animate-spin" />
          <p className="text-sm font-bold text-[#2A1F16]">Retrieving your order tracking timelines...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-12 text-center max-w-md mx-auto space-y-4 rounded-md shadow-hard">
          <ShoppingBag className="w-12 h-12 text-[#7A6652] mx-auto" />
          <h3 className="font-display text-xl font-bold text-[#2A1F16]">No Orders Found</h3>
          <p className="text-sm text-[#4E3C2D]">
            You haven't placed any farm-direct orders matching this status filter yet.
          </p>
          <Link to="/listings" className="btn-mandi-primary text-sm py-2 px-5 inline-flex">
            Start Shopping Farm Direct
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const stepIdx = getStepIndex(order.status);
            const isCancelled = order.status === 'cancelled';
            const listing = order.listingId;
            const farmer = order.farmerId;

            return (
              <div
                key={order._id}
                className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-6 space-y-6 rounded-md shadow-hard"
              >
                {/* Top Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-[#2A1F16]/15">
                  <div className="flex items-start gap-4">
                    <img
                      src={
                        listing?.images?.[0] ||
                        'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=300&auto=format&fit=crop&q=80'
                      }
                      alt={listing?.crop || 'Produce'}
                      className="w-16 h-16 rounded-md object-cover border-2 border-[#2A1F16] bg-[#EFE2CC] shrink-0 shadow-hard-sm"
                    />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-display font-bold text-xl text-[#2A1F16]">
                          {listing?.crop || 'Farm Produce'}
                        </h3>
                        <StatusBadge type="order" status={order.status} />
                        <StatusBadge type="payment" status={order.paymentStatus} />
                      </div>
                      <p className="text-sm text-[#3E6B2E] font-bold">
                        {listing?.variety || 'Direct Harvest'}
                      </p>
                      <p className="text-xs text-[#4E3C2D] mt-1 font-medium">
                        Seller: <strong className="text-[#2A1F16]">{farmer?.name || 'Verified Farmer'}</strong> (📞 {farmer?.phone})
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-display text-3xl font-black text-[#2A1F16]">
                      ₹{order.totalAmount}
                    </p>
                    <p className="text-sm text-[#4E3C2D] font-mono font-bold">
                      {order.quantityKg} kg @ ₹{order.agreedPrice}/kg
                    </p>
                    <p className="text-xs text-[#7A6652] mt-0.5 font-mono">
                      Mode: {order.paymentMethod}
                    </p>
                  </div>
                </div>

                {/* REAL-TIME VISUAL STEPPER TIMELINE */}
                {!isCancelled ? (
                  <div className="py-2">
                    <div className="grid grid-cols-4 gap-2 relative">
                      {/* Connecting Line */}
                      <div className="absolute top-4 left-6 right-6 h-1.5 bg-[#EADDC3] -z-0 rounded-full">
                        <div
                          className="h-full bg-[#3E6B2E] transition-all duration-500 rounded-full"
                          style={{
                            width: `${(Math.max(0, stepIdx) / 3) * 100}%`,
                          }}
                        />
                      </div>

                      {/* Step 1: Placed */}
                      <div className="flex flex-col items-center text-center relative z-10 space-y-1.5">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 border-[#2A1F16] transition-all ${stepIdx >= 0
                              ? 'bg-[#3E6B2E] text-[#FDFBF7] shadow-hard-sm'
                              : 'bg-[#FDFBF7] text-[#7A6652]'
                            }`}
                        >
                          ✓
                        </div>
                        <span className="text-xs font-bold text-[#2A1F16]">Order Placed</span>
                        <span className="text-[11px] text-[#7A6652] font-mono">Buyer Direct</span>
                      </div>

                      {/* Step 2: Confirmed */}
                      <div className="flex flex-col items-center text-center relative z-10 space-y-1.5">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 border-[#2A1F16] transition-all ${stepIdx >= 1
                              ? 'bg-[#3E6B2E] text-[#FDFBF7] shadow-hard-sm'
                              : 'bg-[#FDFBF7] text-[#7A6652]'
                            }`}
                        >
                          {stepIdx >= 1 ? '✓' : '2'}
                        </div>
                        <span
                          className={`text-xs font-bold ${stepIdx >= 1 ? 'text-[#2A1F16]' : 'text-[#7A6652]'
                            }`}
                        >
                          Confirmed
                        </span>
                        <span className="text-[11px] text-[#7A6652] font-mono">Packed at Farm</span>
                      </div>

                      {/* Step 3: In Transit */}
                      <div className="flex flex-col items-center text-center relative z-10 space-y-1.5">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 border-[#2A1F16] transition-all ${stepIdx >= 2
                              ? 'bg-[#E9A319] text-[#2A1F16] shadow-hard-sm'
                              : 'bg-[#FDFBF7] text-[#7A6652]'
                            }`}
                        >
                          {stepIdx >= 2 ? '🚛' : '3'}
                        </div>
                        <span
                          className={`text-xs font-bold ${stepIdx >= 2 ? 'text-[#B87B08]' : 'text-[#7A6652]'
                            }`}
                        >
                          In Transit
                        </span>
                        <span className="text-[11px] text-[#7A6652] font-mono">Direct Logistics</span>
                      </div>

                      {/* Step 4: Delivered */}
                      <div className="flex flex-col items-center text-center relative z-10 space-y-1.5">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 border-[#2A1F16] transition-all ${stepIdx >= 3
                              ? 'bg-[#3E6B2E] text-[#FDFBF7] shadow-hard-sm'
                              : 'bg-[#FDFBF7] text-[#7A6652]'
                            }`}
                        >
                          {stepIdx >= 3 ? '✓' : '4'}
                        </div>
                        <span
                          className={`text-xs font-bold ${stepIdx >= 3 ? 'text-[#3E6B2E]' : 'text-[#7A6652]'
                            }`}
                        >
                          Delivered
                        </span>
                        <span className="text-[11px] text-[#7A6652] font-mono">Doorstep Received</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded bg-[#F9E7E4] border-2 border-[#C23B22] text-[#C23B22] text-xs font-bold">
                    This order was cancelled.
                  </div>
                )}

                {/* Timeline Log Events */}
                <div className="p-4 rounded bg-[#F6EEDC] border-2 border-[#2A1F16] space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#2A1F16] font-mono">
                    Live Tracking Updates & Dispatch Notes
                  </p>
                  <div className="space-y-1.5">
                    {order.timeline?.map((event, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between text-xs text-[#2A1F16] pt-1.5 border-t border-[#2A1F16]/15 first:border-0 font-medium"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-[#3E6B2E]" />
                          <span>{event.note}</span>
                        </div>
                        <span className="text-xs text-[#7A6652] font-mono shrink-0">
                          {new Date(event.timestamp).toLocaleTimeString('en-IN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Delivery Address & Actions */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#4E3C2D] pt-3 border-t-2 border-[#2A1F16]/15">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#C23B22] shrink-0" />
                    <span className="font-medium">
                      Delivery: {order.deliveryAddress?.street},{' '}
                      {order.deliveryAddress?.district}, {order.deliveryAddress?.state} -{' '}
                      {order.deliveryAddress?.pincode}
                    </span>
                  </div>

                  {listing && (
                    <Link
                      to={`/listings/${listing._id}`}
                      className="btn-mandi-secondary min-h-[38px] h-9 text-xs px-4 font-bold"
                    >
                      <span>Re-Order from Farmer</span>
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
