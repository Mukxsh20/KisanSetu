import OnlinePayment from '../components/OnlinePayment';
import React, { useEffect, useState } from 'react';
import {
  Package,
  PlusCircle,
  Clock,
  TrendingUp,
  CheckCircle2,
  Truck,
  Upload,
  ShoppingBag,
  Banknote,
  Star,
} from 'lucide-react';
import { Dashboard, Metrics, Report, useReport, problem, money } from '../components/Dashboard';
import { Inventory, stockState } from '../components/Inventory';
import Dispute from '../components/Dispute';
import { useWords } from '../components/Market';
import { listingsApi, ordersApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

import StatusBadge from '../components/StatusBadge';
import Toast from '../components/Toast';

export default function FarmerDashboard() {
  const { user } = useAuth(),
    w = useWords();
  const [activeTab, select] = useState('listings'),
    [tick, bump] = useState(0),
    [modal, setModal] = useState(null),
    [filter, setFilter] = useState('');
  const [toast, setToast] = useState(null),
    [orderPage, changeOrderPage] = useState(1);
  const [data, setData] = useState(null),
    [error, warn] = useState('');
  const report = useReport(tick);
  const loadData = () => bump((n) => n + 1);
  useEffect(() => {
    let live = true;
    warn('');
    Promise.all([listingsApi.getMyListings(), ordersApi.getMyOrders({ page: orderPage })])
      .then(([a, b]) => {
        if (live) setData({ ...b.data, listings: a.data.listings });
      })
      .catch((e) => {
        if (live) warn(problem(e));
      });
    return () => {
      live = false;
    };
  }, [tick, orderPage]);
  const { listings = [], orders = [], totalPages: orderPages, totalCount } = data || {};
  const available = listings.filter((l) => ['Available', 'Low stock'].includes(stockState(l)));
  const finish = (message) => {
    setToast({ type: 'success', title: 'Inventory updated', message });
    setModal(null);
    setFilter('');
    loadData();
  };
  const tabs = [
    ['listings', w('Inventory', 'फसलें', 'ਫ਼ਸਲਾਂ'), Package, listings.length],
    ['orders', w('Orders', 'ऑर्डर', 'ਆਰਡਰ'), ShoppingBag, totalCount],
    ['analytics', w('Sales', 'बिक्री', 'ਵਿਕਰੀ'), TrendingUp],
    ['payments', w('Payments', 'भुगतान', 'ਭੁਗਤਾਨ'), Banknote],
    ['feedback', w('Feedback', 'समीक्षा', 'ਸਮੀਖਿਆ'), Star],
  ];
  const handleUpdateOrderStatus = async (orderId, newStatus, paymentStatus) => {
    try {
      const res = await ordersApi.updateStatus(orderId, {
        status: newStatus,
        paymentStatus,
      });
      if (res.data?.success) {
        setToast({
          type: 'success',
          title: 'Order Status Updated',
          message: `Order marked as ${newStatus.replace('_', ' ')}.`,
        });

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
    <Dashboard
      title={w('My farm', 'मेरा खेत', 'ਮੇਰਾ ਖੇਤ')}
      subtitle={
        <>
          {user?.name} · <StatusBadge type="kyc" status={user?.verified} /> {user?.verificationNote}
        </>
      }
      tabs={tabs}
      tab={activeTab}
      select={select}
      refresh={loadData}
      tools={
        <>
          <button
            className="chip"
            onClick={() => {
              select('listings');
              setModal({ bulk: true });
            }}
          >
            <Upload size={16} />
            {w('Import CSV', 'CSV आयात', 'CSV ਆਯਾਤ')}
          </button>
          <button
            className="action"
            onClick={() => {
              select('listings');
              setModal({});
            }}
          >
            <PlusCircle size={17} />
            {w('Add listing', 'फसल जोड़ें', 'ਫ਼ਸਲ ਜੋੜੋ')}
          </button>
        </>
      }
    >
      <Toast toast={toast} onClose={() => setToast(null)} />
      {error && <p role="alert">{error}</p>}
      {data ? (
        <>
          {activeTab === 'listings' && (
            <>
              <Metrics
                data={[
                  [w('Live listings', 'सक्रिय फसलें', 'ਸਰਗਰਮ ਫ਼ਸਲਾਂ'), available.length],
                  [
                    w('Available kg', 'उपलब्ध किलो', 'ਉਪਲਬਧ ਕਿਲੋ'),
                    +available.reduce((n, l) => n + l.quantityKg, 0).toFixed(3),
                  ],
                  [
                    w('Stock value', 'स्टॉक मूल्य', 'ਸਟਾਕ ਮੁੱਲ'),
                    money(available.reduce((n, l) => n + l.quantityKg * l.pricePerKg, 0)),
                  ],
                  [tabs[1][1], totalCount],
                ]}
              />
              <div className="row wrap">
                {['Low stock', 'Sold out', 'Hidden'].map((x) => {
                  const n = listings.filter((l) => stockState(l) === x).length;
                  return (
                    n > 0 && (
                      <button
                        key={x}
                        className="chip danger"
                        onClick={() => {
                          select('listings');
                          setFilter(x);
                        }}
                      >
                        {x === 'Low stock'
                          ? w(x, 'कम स्टॉक', 'ਘੱਟ ਸਟਾਕ')
                          : x === 'Sold out'
                            ? w(x, 'बिक चुका', 'ਵਿਕ ਗਿਆ')
                            : w(x, 'छिपी हुई', 'ਲੁਕਿਆ ਹੋਇਆ')}{' '}
                        · {n} →
                      </button>
                    )
                  );
                })}
              </div>
            </>
          )}
          {activeTab === 'listings' && (
            <Inventory {...{ rows: listings, user, modal, setModal, finish, filter, setFilter }} />
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              {orderPages > 1 && (
                <div className="row pages">
                  <button disabled={orderPage <= 1} onClick={() => changeOrderPage(orderPage - 1)}>
                    Previous
                  </button>
                  {orderPage} / {orderPages}
                  <button
                    disabled={orderPage >= orderPages}
                    onClick={() => changeOrderPage(orderPage + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
              {orders.length === 0 ? (
                <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-12 text-center max-w-md mx-auto space-y-4 rounded-md shadow-hard">
                  <Clock className="w-12 h-12 text-[#7A6652] mx-auto" />
                  <h3 className="font-display text-xl font-bold text-[#2A1F16]">
                    No Orders Received Yet
                  </h3>
                  <p className="text-sm text-[#4E3C2D]">
                    When buyers place orders for your produce, they will appear here with delivery
                    details and instant status progression.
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
                          <div className="flex flex-wrap items-center gap-2 flex-wrap">
                            <h4 className="font-display font-bold text-[#2A1F16] text-lg sm:text-xl">
                              {order.crop || order.listingId?.crop} (
                              {order.variety || order.listingId?.variety || 'Produce'})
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
                          <p className="text-[#7A6652] font-bold mb-0.5 font-mono uppercase tracking-wider">
                            Buyer Contact
                          </p>
                          <p className="font-bold text-[#2A1F16] text-sm">
                            {order.buyerId?.name || 'Verified Buyer'}
                          </p>
                          <p className="text-[#4E3C2D] mt-0.5 font-medium">
                            📞{' '}
                            {order.deliveryAddress?.contactPhone ||
                              order.buyerId?.phone ||
                              'Unavailable'}
                          </p>
                        </div>
                        <div>
                          <p className="text-[#7A6652] font-bold mb-0.5 font-mono uppercase tracking-wider">
                            Delivery Destination
                          </p>
                          <p className="text-[#2A1F16] font-medium">
                            {order.deliveryAddress?.street}, {order.deliveryAddress?.district},{' '}
                            {order.deliveryAddress?.state} - {order.deliveryAddress?.pincode}
                          </p>
                          <p className="text-[#3E6B2E] mt-1 font-bold">
                            Payment Method: {order.paymentMethod}
                          </p>
                        </div>
                      </div>

                      {order.refund?.status && (
                        <div className="panel">
                          <b>Refund {order.refund.status}</b>
                          <p>{order.refund.reason}</p>
                          {order.refund.status === 'requested' && (
                            <div className="row wrap">
                              {['approve', 'decline'].map((action) => (
                                <button
                                  className="chip"
                                  key={action}
                                  onClick={async () => {
                                    if (
                                      !window.confirm(
                                        action === 'approve'
                                          ? order.paymentMethod === 'Razorpay'
                                            ? 'Submit a full refund to Razorpay? This can return real funds.'
                                            : 'Agree to refund the full amount directly? This does not transfer money.'
                                          : 'Decline this refund request?',
                                      )
                                    )
                                      return;
                                    try {
                                      await ordersApi.refund(order._id, { action });
                                      loadData();
                                    } catch (err) {
                                      setToast({
                                        type: 'error',
                                        message:
                                          err.response?.data?.message || 'Refresh and try again.',
                                      });
                                    }
                                  }}
                                >
                                  {action === 'approve' ? 'Approve refund' : 'Decline'}
                                </button>
                              ))}
                            </div>
                          )}
                          {order.paymentMethod !== 'Razorpay' &&
                            order.refund.status === 'approved' && (
                              <p>
                                Return the payment directly to the buyer. They can confirm receipt
                                in My orders.
                              </p>
                            )}
                        </div>
                      )}
                      <OnlinePayment order={order} refresh={loadData} />
                      <Dispute order={order} refresh={loadData} />
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <div className="text-xs text-[#4E3C2D] font-medium">
                          Latest Timeline:{' '}
                          <em className="text-[#2A1F16] font-semibold">
                            {order.timeline?.[order.timeline.length - 1]?.note ||
                              'Order recorded in mandi'}
                          </em>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {order.status === 'pending' && (
                            <>
                              <button
                                disabled={
                                  order.paymentMethod === 'Razorpay' &&
                                  order.paymentStatus !== 'paid'
                                }
                                onClick={() => handleUpdateOrderStatus(order._id, 'confirmed')}
                                className="btn-mandi-primary min-h-[40px] text-xs px-4"
                              >
                                <CheckCircle2 className="w-4 h-4 text-[#2A1F16]" />
                                <span>Confirm Order</span>
                              </button>
                              <button
                                onClick={() => {
                                  if (
                                    order.paymentMethod !== 'Razorpay' ||
                                    window.confirm(
                                      'Decline this order and refund any captured payment?',
                                    )
                                  )
                                    handleUpdateOrderStatus(order._id, 'cancelled');
                                }}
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

                          {order.paymentMethod !== 'Razorpay' &&
                            order.status === 'delivered' &&
                            order.paymentStatus === 'pending' && (
                              <button
                                className="btn-mandi-primary"
                                onClick={() => {
                                  if (window.confirm('Have you received the full payment?')) {
                                    handleUpdateOrderStatus(order._id, 'delivered', 'paid');
                                  }
                                }}
                              >
                                Confirm payment received
                              </button>
                            )}
                          {order.status === 'in_transit' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(order._id, 'delivered')}
                              className="btn-mandi-primary min-h-[40px] text-xs px-4 bg-[#3E6B2E] text-[#FDFBF7]"
                            >
                              <CheckCircle2 className="w-4 h-4 text-[#FDFBF7]" />
                              <span>Confirm Delivery</span>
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
        </>
      ) : (
        !error && <p role="status">Loading farm…</p>
      )}
      {['analytics', 'payments', 'feedback'].includes(activeTab) && (
        <Report key={activeTab} mode={activeTab} report={report} />
      )}
    </Dashboard>
  );
}
