import OnlinePayment from '../components/OnlinePayment';
import React, { useEffect, useState } from 'react';
import {
  TrendingUp,
  BarChart3,
  Users,
  ShoppingBag,
  Package,
  ClipboardList,
  MessageSquare,
  ShieldCheck,
} from 'lucide-react';
import {
  Dashboard,
  Metrics,
  Report,
  useReport,
  Export,
  problem,
  money,
  day,
} from '../components/Dashboard';
import { Dialog } from '../components/Market';
import { adminApi, deskApi } from '../api/client';
const tabs = [
  ['analytics', 'Overview', BarChart3],
  ['sales', 'Sales', TrendingUp],
  ['farmers', 'Farmers', ShieldCheck],
  ['buyers', 'Buyers', Users],
  ['listings', 'Listings', Package],
  ['orders', 'Orders', ShoppingBag],
  ['disputes', 'Disputes', MessageSquare],
  ['audit', 'Audit log', ClipboardList],
];
const filters = {
  farmers: ['pending', 'verified', 'suspended'],
  buyers: ['suspended'],
  listings: ['flagged', 'hidden', 'paused'],
  orders: ['outstanding', 'active', 'paid', 'refunds'],
  disputes: ['open', 'resolved'],
  audit: [],
};
const actions = {
  verify: 'Verify farmer',
  revoke: 'Revoke verification',
  hide: 'Hide listing',
  publish: 'Restore listing',
  clear: 'Clear price flag',
  suspend: 'Suspend account',
  restore: 'Restore account',
  resolve: 'Resolve dispute',
  paid: 'Confirm payment',
};
function Review({ kind, refresh, tick }) {
  const [page, go] = useState(1),
    [state, filter] = useState(''),
    [q, search] = useState('');
  const [data, set] = useState(null),
    [error, warn] = useState(''),
    [decision, ask] = useState(null),
    [busy, wait] = useState(false),
    [message, notify] = useState('');
  const lastSearch = React.useRef('');
  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    set(null);
    warn('');
    const timer = setTimeout(
      () =>
        deskApi
          .queue(kind, { state, page, q }, controller.signal)
          .then((r) => {
            if (current) {
              lastSearch.current = q;
              if (page > 1 && page > r.data.pages) go(Math.max(1, r.data.pages));
              else set(r.data);
            }
          })
          .catch((e) => {
            if (current) warn(problem(e));
          }),
      q !== lastSearch.current && q ? 220 : 0,
    );
    return () => {
      controller.abort();
      clearTimeout(timer);
      current = false;
    };
  }, [kind, state, page, q, tick]);
  const account = kind === 'buyers' || kind === 'farmers';
  function button(row, action, label) {
    return (
      <button
        className="chip"
        onClick={() => {
          warn('');
          ask({ action, id: row._id, label });
        }}
      >
        {actions[action]}
      </button>
    );
  }
  async function submit(e) {
    e.preventDefault();
    wait(true);
    const { action, id } = decision;
    try {
      await deskApi.decide(
        kind === 'disputes' ? 'orders' : kind,
        id,
        action,
        e.target.reason.value,
      );
      ask(null);
      notify('Decision saved in the audit log.');
      refresh();
    } catch (err) {
      warn(problem(err));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="deskStack">
      <div className="row between wrap">
        <h2>
          {data && (
            <small>
              {data.total} {data.total === 1 ? 'record' : 'records'}
            </small>
          )}
        </h2>
        <div className="row wrap deskFilters">
          <input
            className="field"
            type="search"
            aria-label="Search records"
            value={q}
            placeholder="Search or paste full ID"
            onChange={(e) => {
              search(e.target.value);
              go(1);
            }}
          />
          {!!filters[kind].length && (
            <select
              aria-label="Filter records"
              className="field"
              value={state}
              onChange={(e) => {
                filter(e.target.value);
                go(1);
              }}
            >
              <option value="">All records</option>
              {filters[kind].map((f) => (
                <option key={f} value={f}>
                  {f === 'outstanding' ? 'Delivered, unpaid' : f[0].toUpperCase() + f.slice(1)}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>
      {message && <p role="status">{message}</p>}
      {error && !decision ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Loading records…</p>
      ) : !data.rows.length ? (
        <p className="notice">No matching records.</p>
      ) : (
        <>
          {kind === 'audit' && (
            <div className="row between wrap">
              <small>Administrative decisions · Current page</small>
              <Export
                name="audit-log"
                rows={data.rows.map((r) => ({
                  Date: r.createdAt,
                  Administrator: r.actor,
                  Action: r.action,
                  Type: r.target,
                  ID: r.targetId,
                  Reason: r.reason,
                }))}
              />
            </div>
          )}
          {data.rows.map((r) => {
            const crop = r.crop || r.listingId?.crop || 'Produce';
            const label = account
              ? r.name
              : kind === 'listings'
                ? crop
                : crop + ' · #' + r._id.slice(-8);
            return (
              <article key={r._id} className="panel deskRow">
                {account ? (
                  <>
                    <div>
                      <div className="row wrap">
                        <h3>{r.name}</h3>
                        {r.suspended && <span className="tag danger">Suspended</span>}
                        {kind === 'farmers' && (
                          <span className="tag">{r.verified ? 'Verified' : 'Pending'}</span>
                        )}
                      </div>
                      <p>
                        @{r.username} · {r.location?.district}, {r.location?.state} · {r.phone}
                      </p>
                      {kind === 'farmers' && (
                        <details>
                          <summary>Verification details</summary>
                          <p>
                            {r.farmerDetails?.farmSizeAcres} acres · {r.farmerDetails?.farmingType}{' '}
                            · {r.farmerDetails?.primaryCrops?.join(', ')}
                          </p>
                          <p>
                            {r.farmerDetails?.kycDocumentNote || 'No documentation note on file.'}
                          </p>
                          <p>{r.verificationNote}</p>
                        </details>
                      )}
                    </div>
                    <div className="row wrap">
                      {kind === 'farmers' && button(r, r.verified ? 'revoke' : 'verify', label)}
                      {button(r, r.suspended ? 'restore' : 'suspend', label)}
                    </div>
                  </>
                ) : kind === 'listings' ? (
                  <>
                    <div>
                      <div className="row wrap">
                        <h3>
                          {crop} · {r.variety}
                        </h3>
                        {r.hidden && <span className="tag danger">Hidden</span>}
                        {r.flagged && <span className="tag danger">Flagged</span>}
                      </div>
                      <p>
                        {r.farmerId?.name} · {r.location?.district} · {r.quantityKg} kg at{' '}
                        {money(r.pricePerKg)}/kg
                      </p>
                      <small>
                        Benchmark {money(r.districtBenchmarkPrice)}/kg ·{' '}
                        {r.paused
                          ? 'Paused'
                          : new Date(r.availableFrom) > new Date()
                            ? 'Scheduled'
                            : r.status.replace('_', ' ')}
                      </small>
                      {r.flagged && <p>{r.flagReason}</p>}
                      <p>{r.moderationNote}</p>
                    </div>
                    <div className="row wrap">
                      {r.flagged && button(r, 'clear', label)}
                      {button(r, r.hidden ? 'publish' : 'hide', label)}
                    </div>
                  </>
                ) : kind === 'audit' ? (
                  <>
                    <div>
                      <b>
                        {actions[r.action] || r.action} · @{r.actor}
                      </b>
                      <p>{r.reason}</p>
                      <small>
                        {r.target} · {r.targetId}
                      </small>
                    </div>
                    <small>{new Date(r.createdAt).toLocaleString('en-IN')}</small>
                  </>
                ) : (
                  <>
                    <div>
                      <h3>{label}</h3>
                      <p>
                        {r.farmerId?.name} → {r.buyerId?.name} · {r.deliveryAddress?.district}
                      </p>
                      <p>
                        {r.quantityKg} kg · {money(r.totalAmount)} · {r.paymentMethod} ·{' '}
                        {r.paymentStatus}
                      </p>
                      <small>
                        {day(r.createdAt)} · {r.status.replace('_', ' ')} · {r._id}
                      </small>
                      {r.refund?.status && (
                        <p>
                          Refund {r.refund.status} · {r.refund.reason}
                        </p>
                      )}
                      {r.dispute?.status && (
                        <div className="line">
                          <b>
                            {r.dispute.status} · {r.dispute.openedBy} · {day(r.dispute.openedAt)}
                          </b>
                          <p>{r.dispute.reason}</p>
                          <p>{r.dispute.resolution}</p>
                        </div>
                      )}
                    </div>
                    <div className="row wrap">
                      <OnlinePayment order={r} refresh={refresh} />
                      {r.gatewayPayment && (
                        <small>
                          {r.gatewayPayment} {r.gatewayRefund}
                        </small>
                      )}
                      {kind === 'orders' &&
                        r.paymentMethod !== 'Razorpay' &&
                        r.status === 'delivered' &&
                        r.paymentStatus === 'pending' &&
                        button(r, 'paid', label)}
                      {r.dispute?.status === 'open' && button(r, 'resolve', label)}
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </>
      )}
      {data && (data.pages > 1 || page > 1) && (
        <div className="pages row">
          <button disabled={page <= 1} onClick={() => go(page - 1)}>
            Previous
          </button>
          {page} / {data.pages}
          <button disabled={page >= data.pages} onClick={() => go(page + 1)}>
            Next
          </button>
        </div>
      )}
      {decision && (
        <Dialog
          title={actions[decision.action]}
          close={() => {
            if (!busy) ask(null);
          }}
        >
          <b>{decision.label}</b>
          <p>
            {{
              paid: 'Record receipt only after checking payment evidence. This does not move money.',
              resolve:
                'The resolution will be shown to both parties. It does not change the payment or order status.',
              suspend:
                'End all sessions and block sign-in. Farm listings will be unavailable. Existing orders remain on record.',
              hide: 'The farmer will see your reason. This removes the listing from browsing and checkout. Existing orders are preserved.',
            }[decision.action] ||
              (['verify', 'revoke'].includes(decision.action)
                ? 'The farmer will see your note. The decision is recorded in the audit log.'
                : 'The decision will be recorded with your administrator account.')}
          </p>
          <form onSubmit={submit} className="space-y-4">
            <label>
              {decision.action === 'resolve' ? 'Resolution' : 'Reason'}
              <textarea className="field" required name="reason" minLength={3} maxLength={500} />
            </label>
            {error && <p role="alert">{error}</p>}
            <button type="submit" className="action" disabled={busy}>
              {actions[decision.action]}
            </button>
          </form>
        </Dialog>
      )}
    </div>
  );
}
export default function AdminDashboard() {
  const [tab, select] = useState('analytics'),
    [tick, set] = useState(0),
    [stats, load] = useState(null),
    [error, warn] = useState('');
  const refresh = () => set((x) => x + 1);
  const report = useReport(tick, tab === 'sales');
  useEffect(() => {
    warn('');
    if (tab !== 'analytics') return;
    const controller = new AbortController();
    let active = true;
    adminApi
      .getStats(controller.signal)
      .then((r) => {
        if (active) load(r.data.stats);
      })
      .catch((e) => {
        if (active) warn(problem(e));
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [tick, tab]);
  return (
    <Dashboard title="Admin" tabs={tabs} tab={tab} select={select} refresh={refresh}>
      {error && <p role="alert">{error}</p>}
      {tab === 'analytics' && !stats && !error && <p role="status">Loading overview…</p>}
      {tab === 'analytics' && stats && (
        <>
          <Metrics
            data={[
              ['Verified farmers', stats.verifiedFarmers, stats.pendingFarmers + ' pending'],
              ['Buyers', stats.totalBuyers],
              ['Active listings', stats.activeListings, stats.flaggedListings + ' price flags'],
              ['Orders', stats.totalOrders, stats.completedOrders + ' completed'],
            ]}
          />
          {!!stats.topCrops?.length && (
            <section className="cropSummary">
              <h2>Most listed crops</h2>
              <table>
                <thead>
                  <tr>
                    <th>Crop</th>
                    <th>Listings</th>
                    <th>Stock (kg)</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.topCrops.map((r) => (
                    <tr key={r.crop}>
                      <td>{r.crop}</td>
                      <td>{r.listingCount}</td>
                      <td>{Number(r.totalVolumeKg).toLocaleString('en-IN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}
        </>
      )}
      {tab === 'analytics' ? null : tab === 'sales' ? (
        <Report report={report} />
      ) : (
        <Review key={tab} kind={tab} tick={tick} refresh={refresh} />
      )}
    </Dashboard>
  );
}
