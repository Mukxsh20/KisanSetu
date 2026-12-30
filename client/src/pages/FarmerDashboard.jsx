import OnlinePayment from '../components/OnlinePayment';
import React, { useEffect, useState } from 'react';
import {
  Package,
  PlusCircle,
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
  const reporting = !['listings', 'orders'].includes(activeTab);
  const report = useReport(tick, reporting);
  const loadData = () => bump((n) => n + 1);
  const section = reporting ? 'report' : activeTab;
  const page = section === 'orders' ? orderPage : 1;
  useEffect(() => {
    warn('');
    if (section === 'report') return;
    const controller = new AbortController();
    const { signal } = controller;
    const request =
      section === 'listings'
        ? listingsApi.getMyListings(signal)
        : ordersApi.getMyOrders({ page }, signal);
    request
      .then((r) => {
        if (!signal.aborted) setData({ section, page, ...r.data });
      })
      .catch((e) => {
        if (!signal.aborted) warn(problem(e));
      });
    return () => controller.abort();
  }, [tick, section, page]);
  const ready = data?.section === section && data.page === page;
  const { listings = [], orders = [], totalPages: orderPages } = ready ? data : {};
  const available = listings.filter((l) => ['Available', 'Low stock'].includes(stockState(l)));
  const finish = (message) => {
    setToast({ type: 'success', title: 'Inventory updated', message });
    setModal(null);
    setFilter('');
    loadData();
  };
  const tabs = [
    ['listings', w('Inventory', 'फसलें', 'ਫ਼ਸਲਾਂ'), Package],
    ['orders', w('Orders', 'ऑर्डर', 'ਆਰਡਰ'), ShoppingBag],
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
        activeTab === 'listings' && (
          <>
            <button
              className="chip"
              onClick={() => {
                setModal({ bulk: true });
              }}
            >
              <Upload size={16} />
              {w('Import CSV', 'CSV आयात', 'CSV ਆਯਾਤ')}
            </button>
            <button
              className="action"
              onClick={() => {
                setModal({});
              }}
            >
              <PlusCircle size={17} />
              {w('Add listing', 'फसल जोड़ें', 'ਫ਼ਸਲ ਜੋੜੋ')}
            </button>
          </>
        )
      }
    >
      <Toast toast={toast} onClose={() => setToast(null)} />
      {error && <p role="alert">{error}</p>}
      {ready ? (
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
                  [
                    w('Low stock', 'कम स्टॉक', 'ਘੱਟ ਸਟਾਕ'),
                    available.filter((l) => stockState(l) === 'Low stock').length,
                  ],
                ]}
              />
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
                <p className="notice">No orders yet.</p>
              ) : (
                <div className="space-y-5">
                  {orders.map((order) =>
                    order.paymentMethod === 'Demo checkout' ? (
                      <article key={order._id} className="panel farmOrder space-y-3">
                        <div className="row wrap between">
                          <h4>
                            {order.crop} · {order.quantityKg} kg
                          </h4>
                          <StatusBadge type="order" status={order.status} />
                        </div>
                        <p>
                          Demo order #{order._id.slice(-6).toUpperCase()} · No payment or delivery
                        </p>
                        {order.status === 'pending' && (
                          <button
                            className="chip"
                            onClick={() => handleUpdateOrderStatus(order._id, 'cancelled')}
                          >
                            Cancel demo order
                          </button>
                        )}
                      </article>
                    ) : (
                      <div key={order._id} className="panel farmOrder space-y-4">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-[#2A1F16]/15">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 flex-wrap">
                              <h4 className="font-display font-bold text-[#2A1F16] text-lg sm:text-xl">
                                {order.crop || order.listingId?.crop} (
                                {order.variety || order.listingId?.variety || 'Produce'})
                              </h4>
                              <StatusBadge type="order" status={order.status} />
                              {order.refund?.status !== 'received' &&
                                (order.status !== 'cancelled' ||
                                  order.paymentStatus === 'paid') && (
                                  <StatusBadge type="payment" status={order.paymentStatus} />
                                )}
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
                              {money(order.totalAmount)}
                            </p>
                            <p className="text-sm text-[#4E3C2D] font-mono font-bold">
                              {order.quantityKg} kg @ ₹{order.agreedPrice}/kg
                            </p>
                          </div>
                        </div>

                        <details className="orderNotes">
                          <summary>Buyer and delivery details</summary>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-[#F6EEDC] p-4 rounded-md border-2 border-[#2A1F16] shadow-hard-sm text-[#2A1F16]">
                            <div>
                              <p className="text-[#7A6652] font-bold mb-0.5 font-mono uppercase tracking-wider">
                                Buyer Contact
                              </p>
                              <p className="font-bold text-[#2A1F16] text-sm">
                                {order.buyerId?.name || 'Buyer'}
                              </p>
                              <p className="text-[#4E3C2D] mt-0.5 font-medium">
                                Phone{' '}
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
                              <p className="text-[#3E6B2E] mt-1 font-bold">{order.paymentMethod}</p>
                            </div>
                          </div>
                        </details>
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
                          {order.timeline?.length > 0 && (
                            <details className="orderNotes">
                              <summary>Order history</summary>
                              {order.timeline.map((e, i) => (
                                <p key={i}>
                                  {new Date(e.timestamp).toLocaleString('en-IN', {
                                    timeZone: 'Asia/Kolkata',
                                  })}{' '}
                                  · {e.note}
                                </p>
                              ))}
                            </details>
                          )}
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
                    ),
                  )}
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        !reporting && !error && <p role="status">Loading…</p>
      )}
      {['analytics', 'payments', 'feedback'].includes(activeTab) && (
        <Report key={activeTab} mode={activeTab} report={report} />
      )}
    </Dashboard>
  );
}
