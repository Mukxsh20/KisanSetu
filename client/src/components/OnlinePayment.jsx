import React, { useState, useEffect } from 'react';
import api from '../api/client';
let loading;
function load() {
  if (window.Razorpay) return Promise.resolve();
  if (!loading)
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = resolve;
      script.onerror = () => {
        loading = null;
        reject(Error('Checkout failed to load.'));
      };
      document.head.appendChild(script);
    });
  return loading;
}
export function useGateway(active) {
  const [config, set] = useState({});
  useEffect(() => {
    if (active)
      api
        .get('/payments/config')
        .then((r) => set(r.data))
        .catch(() => set({}));
  }, [active]);
  return config;
}
export default function OnlinePayment({ order, refresh, buyer = false }) {
  const [cancelled, cancel] = useState(false),
    [busy, wait] = useState(false),
    [message, say] = useState(''),
    [paid, set] = useState(false);
  if (order.paymentMethod !== 'Razorpay') return null;
  const pending =
    !cancelled && !paid && order.paymentStatus === 'pending' && order.status !== 'cancelled';
  const refund = ['approved', 'failed', 'processing'].includes(order.refund?.status);
  if (!pending && !refund && !message) return null;
  async function request(action, response) {
    wait(true);
    say('');
    try {
      const { data } = await api.post('/payments/' + order._id + '/' + action, response || {});
      if (data.checkout) {
        await load();
        const modal = new window.Razorpay({
          ...data.checkout,
          name: 'KisanSetu',
          description: order.crop + ' · #' + order._id.slice(-6),
          handler: (r) => request('verify', r),
          modal: {
            ondismiss: () => {
              wait(false);
              say('Checkout closed. Check status before retrying.');
            },
          },
        });
        modal.open();
        return;
      }
      cancel(data.cancelled);
      set(data.status === 'paid');
      say(
        data.refund
          ? 'Refund · ' + data.refund
          : data.cancelled
            ? 'Order cancelled'
            : data.status === 'paid'
              ? 'Payment verified'
              : 'Awaiting confirmation. If debited, check again before retrying.',
      );
      refresh?.();
    } catch (e) {
      say(e.response?.data?.message || 'Checkout unavailable. Check status before retrying.');
    }
    wait(false);
  }
  return (
    <div>
      <div className="row wrap">
        {pending && buyer && (
          <button disabled={busy} className="action" onClick={() => request('start')}>
            Pay ₹{order.totalAmount} online
          </button>
        )}
        {(pending || refund) && (
          <button className="chip" disabled={busy} onClick={() => request('sync')}>
            {refund ? 'Check refund' : 'Check payment'}
          </button>
        )}
      </div>
      <small role="status">{busy ? 'Contacting Razorpay…' : message}</small>
    </div>
  );
}
