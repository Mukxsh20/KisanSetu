import OnlinePayment from '../components/OnlinePayment';
import Dispute from '../components/Dispute';
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Download } from 'lucide-react';
import { ordersApi } from '../api/client';
import { useMarket, Dialog } from '../components/Market';
import { AddressText } from '../components/AddressBook';
import { ProducePhoto } from '../components/ListingCard';
import StatusBadge from '../components/StatusBadge';
import './shopping.css';

const stages = ['pending', 'confirmed', 'in_transit', 'delivered'];
const rupees = (value) =>
  '₹' + value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = (value) => new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' });
function receipt(o) {
  const demo = o.paymentMethod === 'Demo checkout';
  const a = o.deliveryAddress;
  const doc = document.implementation.createHTMLDocument('KisanSetu purchase ' + o._id);
  const style = doc.createElement('style');
  style.textContent =
    'body{font:16px/1.6 system-ui;color:#173c2b;max-width:720px;margin:5% auto;padding:24px;overflow-wrap:anywhere}h1{font:700 38px Georgia}h2{margin-top:32px;font-size:20px}p{margin:6px 0}strong{display:block;font-size:24px;padding-top:18px}hr{border:none;border-top:1px solid #adc4b4;margin-block:22px}';
  doc.head.append(style);
  const meta = doc.createElement('meta');
  meta.setAttribute('charset', 'utf-8');
  doc.head.prepend(meta);
  function line(tag, value = '') {
    const node = doc.createElement(tag);
    node.textContent = value;
    doc.body.append(node);
  }
  line('b', 'KisanSetu');
  line(
    'h1',
    demo ? 'Demo order record' : o.paymentStatus === 'paid' ? 'Payment receipt' : 'Purchase record',
  );
  line('p', date(o.createdAt) + ' · #' + o._id);
  line('hr');
  line('p', 'Grower · ' + (o.farmerId?.name || 'Unavailable'));
  line('p', 'Buyer · ' + (o.buyerId?.name || 'Unavailable'));
  line('p', [a?.street, a?.village, a?.district, a?.state, a?.pincode].filter(Boolean).join(', '));
  line('h2', o.crop || o.listingId?.crop || 'Produce');
  if (o.origin?.district)
    line(
      'p',
      [o.origin.district, o.origin.state, o.origin.farmingType].filter(Boolean).join(' · '),
    );
  if (o.origin?.harvestDate) line('p', 'Harvested · ' + date(o.origin.harvestDate));
  line(
    'p',
    o.quantityKg +
      ' kg × ' +
      rupees(o.agreedPrice) +
      ' = ' +
      rupees(o.totalAmount - (o.deliveryFee || 0)),
  );
  line(
    'p',
    'Delivery · ' + (o.deliveryFee == null ? 'By agreement, excluded' : rupees(o.deliveryFee)),
  );
  line('strong', 'Order value · ' + rupees(o.totalAmount));
  line('p', 'Status · ' + o.status.replace('_', ' '));
  line(
    'p',
    demo
      ? 'No payment or delivery. This is a test order.'
      : 'Payment · ' + o.paymentMethod + ' · ' + o.paymentStatus,
  );
  if (o.paidAt) line('p', 'Receipt confirmed · ' + date(o.paidAt));
  if (o.gatewayPayment) line('p', 'Razorpay reference · ' + o.gatewayPayment);
  if (o.gatewayRefund) line('p', 'Refund reference · ' + o.gatewayRefund);
  if (o.refund?.status) line('p', 'Refund · ' + o.refund.status);
  line('hr');
  line(
    'small',
    demo
      ? 'Sample prices only. This document is not a receipt or tax invoice.'
      : 'For your records. For a tax invoice, contact the grower.',
  );
  const link = document.createElement('a');
  link.download = 'KisanSetu-' + o._id + '.html';
  link.href = URL.createObjectURL(
    new Blob(['<!doctype html>', doc.documentElement.outerHTML], {
      type: 'text/html;charset=utf-8',
    }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function Purchase({ order: o, refresh }) {
  const { add, busy } = useMarket();
  const [action, set] = useState(''),
    [pending, wait] = useState(false),
    [error, report] = useState('');
  const demo = o.paymentMethod === 'Demo checkout';
  const listing = o.listingId;
  const crop = o.crop || listing?.crop || 'Produce',
    refund = o.refund?.status;
  const stage = stages.indexOf(o.status);
  const delivered = o.status === 'delivered';
  const title = {
    cancel: 'Cancel this order?',
    request: 'Request a refund',
    received: 'Confirm refund received',
  };
  async function submit(e) {
    e.preventDefault();
    wait(true);
    report('');
    try {
      if (action === 'cancel') await ordersApi.cancel(o._id);
      else
        await ordersApi.refund(o._id, {
          action,
          reason: new FormData(e.currentTarget).get('reason'),
        });
      set('');
      refresh();
    } catch (err) {
      report(err.response?.data?.message || 'Please refresh and try again.');
    } finally {
      wait(false);
    }
  }
  return (
    <article className="panel">
      <div className="row between">
        <small>
          #{o._id.slice(-8).toUpperCase()} · {date(o.createdAt)}
        </small>
        <div className="row">
          <StatusBadge type="order" status={o.status} />
          {!demo &&
            refund !== 'received' &&
            (o.status !== 'cancelled' || o.paymentStatus === 'paid') && (
              <StatusBadge type="payment" status={o.paymentStatus} />
            )}
        </div>
      </div>
      <div className="row between purchaseInfo">
        <div className="row">
          <div className="photo orderPhoto">
            <ProducePhoto listing={listing} />
          </div>
          <div>
            <h3>{crop}</h3>
            <small>
              {o.quantityKg} kg × {rupees(o.agreedPrice)}
            </small>
            <p>{o.farmerId?.name}</p>
            {demo && <p>Test order · No payment or delivery</p>}
          </div>
        </div>
        <div>
          <b className="orderTotal">{rupees(o.totalAmount)}</b>
          <p>{o.paymentMethod}</p>
          <small>
            {o.deliveryFee == null
              ? 'Delivery by agreement'
              : o.deliveryFee === 0
                ? 'Free delivery'
                : rupees(o.deliveryFee) + ' delivery included'}
          </small>
        </div>
      </div>
      {!demo && o.deliveryDays && stage >= 0 && !delivered && (
        <p>
          Estimated delivery by {date(new Date(o.createdAt).getTime() + o.deliveryDays * 86400000)}
        </p>
      )}
      {refund && (
        <p role="status" className="feeNotice">
          Refund {refund}.{' '}
          {refund === 'approved' && o.paymentMethod !== 'Razorpay'
            ? 'Confirm only after the grower has returned your money.'
            : o.refund.reason}
        </p>
      )}
      {!demo && <OnlinePayment buyer order={o} refresh={refresh} />}
      {!demo && <Dispute order={o} refresh={refresh} />}
      <details>
        <summary>{demo ? 'Order details' : 'Delivery and tracking'}</summary>
        {!demo && stage >= 0 && (
          <ol aria-label="Delivery progress" className="statusLine">
            {stages.map((s, i) => (
              <li
                key={s}
                className={i <= stage ? 'reached' : ''}
                aria-current={i === stage ? 'step' : undefined}
              >
                {s.replace('_', ' ')}
              </li>
            ))}
          </ol>
        )}

        {o.origin?.district && (
          <p>
            Origin · {o.origin.district}, {o.origin.state} · {o.origin.farmingType}
            {o.origin.harvestDate && ' · Harvested ' + date(o.origin.harvestDate)}
          </p>
        )}
        {o.gatewayPayment && <p>Razorpay reference · {o.gatewayPayment}</p>}
        <AddressText address={o.deliveryAddress} />
        {!demo && o.farmerId?.phone && (
          <a className="textAction" href={'tel:' + o.farmerId.phone}>
            Call grower · {o.farmerId.phone}
          </a>
        )}
        {o.timeline?.map((event, i) => (
          <p className="line" key={i}>
            <b>
              {new Date(event.timestamp).toLocaleString('en-IN')} · {event.updatedBy}
            </b>
            <br />
            {event.note}
          </p>
        ))}
      </details>
      {delivered &&
        (o.review?.rating ? (
          <p>Reviewed · {o.review.rating}/5</p>
        ) : (
          <Review order={o} refresh={refresh} />
        ))}
      <div className="line row wrap">
        {listing &&
          !listing.archived &&
          !listing.hidden &&
          !listing.paused &&
          !(new Date(listing.availableFrom) > new Date()) &&
          listing.status === 'available' && (
            <button className="chip" disabled={busy} onClick={() => add(listing, o.quantityKg)}>
              Buy again
            </button>
          )}
        <button className="chip" onClick={() => receipt(o)}>
          <Download size={16} />
          Download record
        </button>
        {stage >= 0 &&
          stage < 2 &&
          (o.paymentStatus !== 'paid' || o.paymentMethod === 'Razorpay') && (
            <button className="textAction" onClick={() => set('cancel')}>
              Cancel order
            </button>
          )}
        {delivered && o.paymentStatus === 'paid' && !refund && (
          <button className="textAction" onClick={() => set('request')}>
            Request refund
          </button>
        )}
        {refund === 'approved' && o.paymentMethod !== 'Razorpay' && (
          <button className="action" onClick={() => set('received')}>
            Confirm refund
          </button>
        )}
      </div>
      {action && (
        <Dialog
          title={title[action]}
          close={() => {
            if (!pending) set('');
          }}
        >
          <form onSubmit={submit} className="stack">
            <b>
              {crop} · {rupees(o.totalAmount)}
            </b>
            {action === 'request' ? (
              <label>
                Reason for the grower
                <textarea className="field" name="reason" minLength={3} maxLength={500} required />
              </label>
            ) : (
              <p>
                {action === 'cancel'
                  ? (o.paymentMethod === 'Razorpay'
                      ? 'Any captured payment will be submitted for a full refund. '
                      : '') + 'This item will be returned to stock. Other orders stay unchanged.'
                  : 'Only confirm if you have received the full amount directly from the grower.'}
              </p>
            )}
            {action !== 'cancel' && (
              <p>
                {o.paymentMethod === 'Razorpay'
                  ? 'Approved refunds go to the original payment method.'
                  : 'KisanSetu records the request. Money is returned directly by the grower.'}
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="action" disabled={pending}>
              {action === 'request'
                ? 'Send request'
                : action === 'cancel'
                  ? 'Yes, cancel order'
                  : 'I received my refund'}
            </button>
          </form>
        </Dialog>
      )}
    </article>
  );
}
export default function BuyerDashboard() {
  const [status, filter] = useState('all'),
    [page, go] = useState(1),
    [data, set] = useState(null),
    [summary, updateSummary] = useState(null),
    [error, warn] = useState(''),
    [tick, reload] = useState(0);
  function refresh() {
    reload((n) => n + 1);
  }
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    ordersApi
      .getMyOrders({ status, page, limit: 10 }, controller.signal)
      .then((r) => {
        if (active) {
          set(r.data);
          updateSummary(r.data.summary || {});
          warn('');
        }
      })
      .catch(() => {
        if (active) warn('Could not refresh your orders.');
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [status, page, tick]);
  useEffect(() => {
    if (
      !data?.summary?.active &&
      !data?.orders.some((o) => o.refund?.status === 'requested' || o.dispute?.status === 'open')
    )
      return;
    const timer = setTimeout(() => {
      if (!document.hidden) refresh();
    }, 30000);
    const resume = () => {
      if (!document.hidden) refresh();
    };
    document.addEventListener('visibilitychange', resume);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', resume);
    };
  }, [data]);

  return (
    <div className="shell shopping history">
      <div className="row between">
        <h1>My orders</h1>
        <button className="icon" aria-label="Refresh orders" onClick={refresh}>
          <RefreshCw size={18} />
        </button>
      </div>
      {summary && (
        <div className="metrics">
          {[
            ['Purchases', summary.purchases || 0],
            ['Active orders', summary.active || 0],
            ['Delivered', summary.delivered || 0],
            ['Net paid', rupees(summary.spent || 0)],
          ].map(([name, value]) => (
            <div key={name}>
              <small>{name}</small>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      )}
      <label className="orderFilter">
        Order status
        <select
          className="field"
          value={status}
          onChange={(e) => {
            filter(e.target.value);
            go(1);
            set(null);
            warn('');
          }}
        >
          {['all', ...stages, 'cancelled'].map((s) => (
            <option key={s} value={s}>
              {s === 'all' ? 'All orders' : s[0].toUpperCase() + s.slice(1).replace('_', ' ')}
            </option>
          ))}
        </select>
      </label>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <div className="skeleton" role="status">
          Loading orders…
        </div>
      ) : !data.orders.length ? (
        <div className="notice">
          No matching orders.{' '}
          <Link className="more" to="/listings">
            Explore produce →
          </Link>
        </div>
      ) : (
        data.orders.map((o) => <Purchase key={o._id} order={o} refresh={refresh} />)
      )}
      {data?.totalPages > 1 && (
        <div className="row pages">
          <button
            disabled={page === 1}
            onClick={() => {
              set(null);
              go(page - 1);
            }}
          >
            Previous
          </button>
          {page} / {data.totalPages}
          <button
            disabled={page === data.totalPages}
            onClick={() => {
              set(null);
              go(page + 1);
            }}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
function Review({ order, refresh }) {
  const [error, set] = useState('');
  return (
    <details>
      <summary className="cursor-pointer font-bold">Review this purchase</summary>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          try {
            await ordersApi.review(order._id, {
              rating: Number(form.get('rating')),
              comment: form.get('comment'),
            });
            refresh();
          } catch (err) {
            set(err.response?.data?.message || 'Could not save review.');
          }
        }}
      >
        <label>
          Rating
          <select className="field" name="rating">
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} / 5
              </option>
            ))}
          </select>
        </label>
        <label>
          Public review (omit contact details)
          <textarea className="field" name="comment" required maxLength={500} />
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="action">Publish review</button>
      </form>
    </details>
  );
}
