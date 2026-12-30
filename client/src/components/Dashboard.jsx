import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { deskApi } from '../api/client';
import { useWords } from './Market';
import './dashboard.css';

export const money = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const day = (date) =>
  date
    ? new Date(date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' })
    : '—';
export const problem = (err) =>
  err.response?.data?.message || err.message || 'Unable to load records.';
export function Dashboard({ title, subtitle, tools, tabs, tab, select, refresh, children }) {
  return (
    <div className="shell desk">
      <div className="row between wrap deskHead">
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="row wrap deskTools">
          {tools}
          <button
            className="icon"
            aria-label="Refresh dashboard"
            title="Refresh dashboard"
            onClick={refresh}
          >
            <RefreshCw />
          </button>
        </div>
      </div>
      <select
        className="field deskPicker"
        aria-label="Dashboard section"
        value={tab}
        onChange={(e) => select(e.target.value)}
      >
        {tabs.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <nav className="deskTabs" aria-label="Dashboard sections">
        {tabs.map(([id, name, Icon, count]) => (
          <button
            key={id}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => select(id)}
          >
            <Icon size={17} />
            {name}
            {count > 0 && <span>{count}</span>}
          </button>
        ))}
      </nav>
      {children}
    </div>
  );
}
export function Metrics({ data }) {
  return (
    <div className="deskMetrics">
      {data.map(([label, value, hint]) => (
        <div key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
          {hint && <small>{hint}</small>}
        </div>
      ))}
    </div>
  );
}
export function csvFile(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff', text], { type: 'text/csv;charset=utf-8' }));
  a.download = name + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function Export({ rows, name, count = rows.length }) {
  const [error, warn] = useState(''),
    [busy, wait] = useState(false);
  async function download(excel) {
    wait(true);
    warn('');
    try {
      const records = typeof rows === 'function' ? rows() : rows;
      const fields = Object.keys(records[0]);
      const values = records.map((r) => fields.map((f) => r[f] ?? ''));
      if (excel) {
        const { default: write } = await import('write-excel-file/browser');
        const header = fields.map((value) => ({
          value,
          type: String,
          fontWeight: 'bold',
          backgroundColor: '#1D543B',
          color: '#FFFFFF',
        }));
        await write(
          [
            header,
            ...values.map((row) =>
              row.map((value) => ({ value, type: typeof value === 'number' ? Number : String })),
            ),
          ],
          {
            columns: fields.map((f) => ({
              width: ['ID', 'Comment', 'Reason'].includes(f) ? 34 : 21,
            })),
          },
        ).toFile(name + '.xlsx');
      } else {
        const { default: Papa } = await import('papaparse');
        csvFile(name, Papa.unparse([fields, ...values], { escapeFormulae: /^[\s]*[=+@\-\t\r]/ }));
      }
    } catch (err) {
      warn('Export failed. Try the other format.');
      console.error(err);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="exports">
      <select
        className="field"
        aria-label="Export format"
        value=""
        disabled={!count || busy}
        onChange={(e) => {
          if (e.target.value) download(e.target.value === 'xlsx');
        }}
      >
        <option disabled value="">
          {busy ? 'Preparing…' : 'Export'}
        </option>
        <option value="csv">CSV</option>
        <option value="xlsx">Excel</option>
      </select>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
function totals(records, get) {
  const map = new Map();
  for (const r of records) {
    const key = get(r);
    const x = map.get(key) || { name: key, kg: 0, orders: 0, value: 0 };
    x.kg += r.kg;
    x.value += r.value;
    x.orders += 1;
    map.set(key, x);
  }
  return [...map.values()].sort((a, b) => b.value - a.value);
}
function Breakdown({ title, items, volume = false }) {
  const field = volume ? 'kg' : 'value';
  const sorted = [...items].sort((a, b) => b[field] - a[field]);
  return (
    <div className="panel breakdown">
      <h3>{title}</h3>
      {!items.length && <p>No sales in this period.</p>}
      {sorted.map((x) => (
        <div key={x.name}>
          <div className="row between">
            <b>{x.name}</b>
            <span>{volume ? +x.kg.toFixed(3) + ' kg' : money(x.value)}</span>
          </div>
          <div className="meter">
            <i style={{ width: (100 * x[field]) / (sorted[0][field] || 1) + '%' }} />
          </div>
          <small>
            {x.orders} orders · {volume ? money(x.value) : +x.kg.toFixed(3) + ' kg'}
          </small>
        </div>
      ))}
    </div>
  );
}
export function useReport(tick, enabled) {
  const [range, setRange] = useState({}),
    [rows, set] = useState([]),
    [loading, wait] = useState(true),
    [error, warn] = useState('');
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let active = true;
    wait(true);
    warn('');
    set([]);
    deskApi
      .report(range, controller.signal)
      .then((r) => {
        if (active) set(r.data.rows);
      })
      .catch((e) => {
        if (active) warn(problem(e));
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [range, tick, enabled]);
  return { range, setRange, rows, loading, error };
}
export function Report({ report, mode = 'analytics' }) {
  const { rows, range, setRange, loading, error } = report;
  const w = useWords();
  const [filter, change] = useState('');
  const key = filter.trim().toLowerCase();
  const selected = rows.filter((r) =>
    [r.crop, r.district, r.state].some((x) => x.toLowerCase().includes(key)),
  );
  const valid = selected.filter((r) => r.status !== 'cancelled' && r.refund !== 'received');
  const paid = valid.filter((r) => r.payment === 'paid');
  const comparable = paid.filter((r) => r.origin?.mandiPrice > 0);
  const direct =
    comparable.reduce((s, r) => s + Math.round((r.value - (r.delivery || 0)) * 100), 0) / 100;
  const wholesale =
    comparable.reduce((s, r) => s + Math.round(r.kg * r.origin.mandiPrice * 100), 0) / 100;
  const pending = valid.filter((r) => r.status === 'delivered' && r.payment === 'pending');
  const reviews = selected.filter((r) => r.rating);
  const sum = (arr) => arr.reduce((a, b) => a + b.value, 0);
  const feedback = mode === 'feedback',
    payments = mode === 'payments';
  const lines = feedback
    ? reviews
    : payments
      ? selected.filter((r) => r.payment === 'paid' || r.status === 'delivered')
      : selected;
  const records = () =>
    lines.map((r) => ({
      ID: r.id,
      Date: day(r.created),
      Crop: r.crop,
      District: r.district,
      State: r.state,
      Kg: r.kg,
      'Order INR': r.value,
      'Grower district': r.origin?.district,
      'AGMARKNET INR/kg': r.origin?.mandiPrice,
      'Trading date': day(r.origin?.mandiDate),
      'Delivery INR': r.delivery ?? 'By agreement',
      Status: r.status,
      Method: r.method,
      Payment: r.payment,
      'Confirmed on': day(r.paidAt),
      Refund: r.refund,
      Rating: r.rating,
      Comment: r.comment,
    }));
  const districts = totals(valid, (r) => r.district + ', ' + r.state);
  const crops = totals(valid, (r) => r.crop);
  const monthOf = (r) => new Date(+new Date(r.created) + 19800000).toISOString().slice(0, 7);
  const monthlyRegions = totals(
    valid,
    (r) => monthOf(r) + ' · ' + r.district + ', ' + r.state,
  ).sort((a, b) => b.name.slice(0, 7).localeCompare(a.name.slice(0, 7)) || b.kg - a.kg);
  const months = totals(valid, monthOf).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="deskStack">
      <div className="row between wrap">
        <h2>
          {feedback
            ? w('Customer feedback', 'ग्राहक समीक्षा', 'ਗਾਹਕ ਸਮੀਖਿਆ')
            : payments
              ? w('Payment history', 'भुगतान इतिहास', 'ਭੁਗਤਾਨ ਇਤਿਹਾਸ')
              : w('Sales overview', 'बिक्री विवरण', 'ਵਿਕਰੀ ਵੇਰਵਾ')}
        </h2>
        <Export name={mode} rows={records} count={lines.length} />
      </div>
      <div className="row wrap deskFilters">
        <label>
          {w('Orders from', 'आरंभ', 'ਸ਼ੁਰੂ')}
          <input
            type="date"
            className="field"
            value={range.from || ''}
            onChange={(e) => setRange({ ...range, from: e.target.value || undefined })}
          />
        </label>
        <label>
          {w('Through', 'अंत', 'ਅੰਤ')}
          <input
            type="date"
            className="field"
            value={range.to || ''}
            onChange={(e) => setRange({ ...range, to: e.target.value || undefined })}
          />
        </label>
        <label>
          {w('Search', 'खोज', 'ਖੋਜ')}
          <input
            className="field"
            type="search"
            placeholder="Crop, district or state"
            value={filter}
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <button
          className="chip"
          disabled={!filter && !range.from && !range.to}
          onClick={() => {
            if (range.from || range.to) setRange({});
            change('');
          }}
        >
          Reset
        </button>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : loading ? (
        <p role="status">Loading records…</p>
      ) : (
        <>
          {feedback ? (
            <div className="panel">
              <h3>
                {reviews.length
                  ? (reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1) +
                    '/5 · ' +
                    reviews.length +
                    ' verified reviews'
                  : 'No verified reviews yet'}
              </h3>
              {reviews.map((r) => (
                <article className="line" key={r.id}>
                  <b>
                    {r.crop} · {r.rating}/5
                  </b>
                  <p>{r.comment}</p>
                  <small>
                    {r.district} · Ordered {day(r.created)}
                  </small>
                </article>
              ))}
            </div>
          ) : (
            <>
              <Metrics
                data={[
                  [
                    w('Order value', 'ऑर्डर मूल्य', 'ਆਰਡਰ ਮੁੱਲ'),
                    money(sum(valid)),
                    valid.length + ' orders',
                  ],
                  [w('Received', 'प्राप्त', 'ਪ੍ਰਾਪਤ'), money(sum(paid)), paid.length + ' payments'],
                  [
                    w('Delivered, unpaid', 'भुगतान शेष', 'ਬਕਾਇਆ'),
                    money(sum(pending)),
                    pending.length + ' orders',
                  ],
                  [
                    w('Volume', 'मात्रा', 'ਮਾਤਰਾ'),
                    +valid.reduce((n, r) => n + r.kg, 0).toFixed(3) + ' kg',
                    districts.length + ' destinations',
                  ],
                ]}
              />
              <small>
                Order dates use Indian Standard Time. Totals include quoted delivery and exclude
                cancellations and confirmed refunds. Receipts include verified online payments and
                manually confirmed transfers.
              </small>
              {!payments && (
                <>
                  <div className="panel">
                    {comparable.length > 0 && (
                      <div className="notice">
                        <h3>Direct sales compared with mandi rates</h3>
                        <p>
                          {money(direct)} in paid produce sales compared with {money(wholesale)} at
                          the reported district prices. Difference {money(direct - wholesale)}.
                        </p>
                        <small>
                          Based on {comparable.length} paid orders with AGMARKNET reports up to
                          seven days old at checkout. Excludes delivery. This compares gross prices
                          before costs.
                        </small>
                      </div>
                    )}
                    <h3>Monthly order value</h3>
                    <div
                      className="monthBars"
                      role="region"
                      aria-label="Monthly sales"
                      tabIndex={0}
                    >
                      {months.map((x) => (
                        <div key={x.name}>
                          <small>{money(x.value)}</small>
                          <i
                            style={{
                              height: Math.max(
                                3,
                                (120 * x.value) / Math.max(...months.map((y) => y.value)),
                              ),
                            }}
                          />
                          <b>{x.name}</b>
                        </div>
                      ))}
                    </div>
                    {!months.length && <p>No orders in this period.</p>}
                  </div>
                  <div className="deskColumns">
                    <Breakdown
                      title={w('Sales by crop', 'फसल की बिक्री', 'ਫ਼ਸਲ ਦੀ ਵਿਕਰੀ')}
                      items={crops}
                    />
                    <Breakdown
                      volume
                      title={w('Demand by delivery district', 'जिले की मांग', 'ਜ਼ਿਲ੍ਹੇ ਦੀ ਮੰਗ')}
                      items={districts}
                    />
                  </div>
                  {monthlyRegions.length > 0 && (
                    <details className="panel">
                      <summary className="cursor-pointer">
                        {w(
                          'Monthly demand by district',
                          'जिलेवार मासिक मांग',
                          'ਜ਼ਿਲ੍ਹੇ ਅਨੁਸਾਰ ਮਹੀਨਾਵਾਰ ਮੰਗ',
                        )}
                      </summary>
                      <div
                        className="deskScroll"
                        role="region"
                        aria-label="Report table"
                        tabIndex={0}
                      >
                        <table>
                          <thead>
                            <tr>
                              <th>Month · District</th>
                              <th>Orders</th>
                              <th>Volume (kg)</th>
                              <th>Order value</th>
                            </tr>
                          </thead>
                          <tbody>
                            {monthlyRegions.map((x) => (
                              <tr key={x.name}>
                                <td>{x.name}</td>
                                <td>{x.orders}</td>
                                <td>{+x.kg.toFixed(3)}</td>
                                <td>{money(x.value)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  )}
                  <div className="row between wrap">
                    <small>Regional totals for the selected orders</small>
                    <Export
                      name="regional-sales"
                      rows={districts.map((x) => ({
                        Destination: x.name,
                        Orders: x.orders,
                        Kg: +x.kg.toFixed(3),
                        INR: +x.value.toFixed(2),
                      }))}
                    />
                  </div>
                </>
              )}
              <div className="deskScroll" role="region" aria-label="Report table" tabIndex={0}>
                <table>
                  <thead>
                    <tr>
                      {[
                        'Order',
                        'Crop',
                        'District',
                        'Order value',
                        'Method',
                        'Payment',
                        'Confirmed',
                      ].map((k) => (
                        <th key={k}>{k}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((r) => (
                      <tr key={r.id}>
                        <td>
                          #{r.id.slice(-8)}
                          <small>{day(r.created)}</small>
                        </td>
                        <td>
                          {r.crop}
                          <small>{r.kg} kg</small>
                        </td>
                        <td>{r.district}</td>
                        <td>{money(r.value)}</td>
                        <td>{r.method}</td>
                        <td>
                          {r.refund
                            ? 'Refund ' + r.refund
                            : r.status === 'cancelled'
                              ? 'Cancelled'
                              : r.payment}
                        </td>
                        <td>{day(r.paidAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!lines.length && <p className="notice">No matching records.</p>}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
