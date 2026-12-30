import OnlinePayment, { useGateway } from '../components/OnlinePayment';
import React, { useEffect, useState, useRef } from 'react';
import { Link, useLocation, useSearchParams, useNavigate, Navigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  Heart,
  Truck,
  MapPin,
  CreditCard,
  Trash2,
} from 'lucide-react';
import { useMarket, Dialog } from '../components/Market';
import { AddressBook, AddressText } from '../components/AddressBook';
import { imageUrl } from '../components/ListingCard';
import { useAuth } from '../context/AuthContext';
import { ordersApi, shoppingApi } from '../api/client';
import './shopping.css';

const money = (paise) =>
  '₹' +
  (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function subtotal(l, qty) {
  const grams = BigInt(Math.round(qty * 1000));
  return Number((BigInt(Math.round(l.pricePerKg * 100)) * grams + 500n) / 1000n);
}
function useQuote(rows) {
  const ids = rows.map((x) => x.id).join(',');
  const [index, set] = useState({}),
    [version, refresh] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    let active = true;
    if (!ids) return;
    set({ loading: true });
    shoppingApi
      .quote(ids.split(','), ctl.signal)
      .then(({ data }) => {
        if (active) set({ ids, prices: new Map(data.listings.map((l) => [l._id, l])) });
      })
      .catch(() => {
        if (active) set({ problem: true });
      });
    return () => {
      active = false;
      ctl.abort();
    };
  }, [ids, version]);
  return {
    ...index,
    loading: ids && index.ids !== ids && !index.problem,
    retry: () => refresh((n) => n + 1),
  };
}
function Quantity({ row, listing }) {
  const { cart, update, busy } = useMarket();
  const [draft, change] = useState(String(row.qty));
  useEffect(() => change(String(row.qty)), [row.qty]);
  async function commit(value) {
    const qty = Number(value);
    if (!/^\d+(\.\d{1,3})?$/.test(String(value)) || qty < 1 || qty > 1e7) {
      change(String(row.qty));
      return;
    }
    change(String(qty));
    if (
      qty !== row.qty &&
      !(await update({ cart: cart.map((x) => (x.id === row.id ? { ...x, qty } : x)) }))
    )
      change(String(row.qty));
  }
  return (
    <div className="stepper row">
      <button
        aria-label={'Decrease ' + row.crop}
        disabled={busy || row.qty <= 1}
        onClick={() => commit(Math.max(1, +(row.qty - 1).toFixed(3)))}
      >
        <Minus size={16} />
      </button>
      <input
        aria-label={row.crop + ' kilograms'}
        inputMode="decimal"
        value={draft}
        disabled={busy}
        onChange={(e) => change(e.target.value)}
        onBlur={() => commit(draft)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.target.blur();
        }}
      />
      kg
      <button
        aria-label={'Increase ' + row.crop}
        disabled={busy || row.qty >= listing.quantityKg}
        onClick={() => commit(Math.min(listing.quantityKg, +(row.qty + 1).toFixed(3)))}
      >
        <Plus size={16} />
      </button>
    </div>
  );
}
function Product({ item, wish, checkout, toggle }) {
  const { l, row, invalid } = item;
  const { cart, saved, update, busy, add } = useMarket();
  const [failed, set] = useState(false);
  const without = cart.filter((x) => x.id !== row.id);
  const liked = saved.some((x) => x.id === row.id);
  return (
    <article className={'shopItem' + (l?.images?.[0] && !failed ? '' : ' noImage')}>
      {l?.images?.[0] && !failed && (
        <div className="photo">
          <img loading="lazy" alt="" src={imageUrl(l.images[0])} onError={() => set(true)} />
        </div>
      )}
      <div className="shopInfo">
        <div className="row between wrap">
          <div className="row">
            {!wish && !checkout && toggle && (
              <input
                aria-label={'Include ' + row.crop}
                type="checkbox"
                checked={item.selected}
                onChange={() => toggle(row.id)}
              />
            )}
            <h3>{l ? <Link to={'/listings/' + row.id}>{l.crop}</Link> : row.crop}</h3>
          </div>
          {l && <b>{wish ? '₹' + l.pricePerKg + '/kg' : money(subtotal(l, row.qty))}</b>}
        </div>
        {l && (
          <small>
            {l.variety}
            {!wish && ' · ₹' + l.pricePerKg + '/kg'}
            {checkout && ' · ' + row.qty + ' kg'}
          </small>
        )}
        {l && row.price != null && l.pricePerKg !== row.price && (
          <p className="changed">
            {l.pricePerKg < row.price ? 'Price dropped' : 'Price changed'} from ₹{row.price}/kg
          </p>
        )}
        {invalid && (
          <p className="changed">
            {!l || l.status !== 'available' || l.quantityKg < 1
              ? 'Currently unavailable'
              : 'Only ' + l.quantityKg + ' kg available. Reduce the quantity.'}
          </p>
        )}
        {l && !wish && (
          <small className="row">
            <Truck size={16} />
            {l.deliveryFee == null
              ? 'Delivery by agreement'
              : l.deliveryFee
                ? '₹' + l.deliveryFee + ' delivery'
                : 'Free delivery'}
            {l.deliveryDays
              ? ' · ' + l.deliveryDays + (l.deliveryDays === 1 ? ' day' : ' days')
              : ''}
          </small>
        )}
        {!checkout && (
          <div className="row wrap controls">
            {wish ? (
              without.length !== cart.length ? (
                <span className="inBasket">
                  In basket · {cart.find((x) => x.id === row.id).qty} kg
                </span>
              ) : (
                l && (
                  <button
                    disabled={busy || invalid}
                    className="chip"
                    onClick={() => add(l, row.qty)}
                  >
                    Add to basket
                  </button>
                )
              )
            ) : (
              l && l.status === 'available' && <Quantity row={row} listing={l} />
            )}
            {!wish && !liked && (
              <button
                disabled={busy}
                className="textAction"
                onClick={() => update({ cart: without, saved: [...saved, { ...row, qty: 1 }] })}
              >
                Save for later
              </button>
            )}
            <button
              className="icon"
              disabled={busy}
              aria-label={'Remove ' + row.crop}
              onClick={() =>
                update(wish ? { saved: saved.filter((x) => x.id !== row.id) } : { cart: without })
              }
            >
              <Trash2 />
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

export default function ShoppingPage({ page }) {
  const { user, isBuyer, loading } = useAuth();
  const { ready, cart, saved, error, reload } = useMarket();
  const location = useLocation();
  const [params] = useSearchParams();
  const direct = page === 'checkout' && params.get('buy');
  const selection = page === 'checkout' && params.get('items')?.split(',');
  const basket = selection ? cart.filter((x) => selection.includes(x.id)) : cart;
  const rows = direct
    ? [{ id: direct, qty: Number(params.get('qty') || 1) }]
    : page === 'wishlist'
      ? saved
      : basket;
  if (loading) return <div className="notice">Loading…</div>;
  if (user && !isBuyer)
    return <div className="notice">Please sign in with a buyer account to shop.</div>;
  if (!user && ['checkout', 'addresses'].includes(page))
    return (
      <Navigate
        replace
        to="/login"
        state={{ from: { pathname: location.pathname + location.search } }}
      />
    );
  if (!ready)
    return (
      <div className="notice" role="status">
        {error ? <button onClick={reload}>Retry</button> : 'Loading…'}
      </div>
    );
  if (page === 'addresses')
    return (
      <div className="shell shopping narrow">
        <Link className="more" to="/buyer/dashboard">
          <ArrowLeft /> My orders
        </Link>
        <h1>Address book</h1>
        <div className="panel savedAddresses">
          <AddressBook />
        </div>
      </div>
    );
  if (
    direct &&
    (!/^[a-f0-9]{24}$/.test(direct) ||
      !/^\d+(\.\d{1,3})?$/.test(String(rows[0].qty)) ||
      rows[0].qty < 1 ||
      rows[0].qty > 1e7)
  )
    return (
      <div className="notice">
        Invalid item. <Link to="/listings">Browse produce</Link>
      </div>
    );
  return <Shop key={location.key + (user?._id || '')} rows={rows} page={page} direct={direct} />;
}

function Shop({ rows, page, direct }) {
  const { cart, saved, busy, revision, reload, addresses, update, drops } = useMarket();
  const { wishlistQuote } = useMarket();
  const current = useQuote(page === 'wishlist' ? [] : rows);
  const quote = page === 'wishlist' ? wishlistQuote : current;
  const navigate = useNavigate();
  const [address, select] = useState(addresses[0]);
  const [chosenMethod, pay] = useState('Cash on Delivery');
  const [step, next] = useState(1);
  const [problem, report] = useState('');
  const [placing, setBusy] = useState(false);
  const [complete, done] = useState(null);
  const [acknowledged, acknowledge] = useState(false);
  const [excluded, exclude] = useState([]);
  function toggle(id) {
    exclude((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));
  }
  const [clear, confirm] = useState(false);
  const attempt = useRef(null);
  const checkout = page === 'checkout',
    wish = page === 'wishlist';
  const gateway = useGateway(checkout);
  const demoComplete = complete?.[0]?.paymentMethod === 'Demo checkout';
  if (complete)
    return (
      <div className="shell shopping narrow">
        <div className="panel success" role="status">
          <CheckCircle2 size={48} />
          <h1>{demoComplete ? 'Demo order placed' : 'Order placed'}</h1>
          <p>
            {demoComplete
              ? 'No payment or delivery. Cancel from My orders to release the test stock.'
              : chosenMethod === 'Razorpay'
                ? 'Pay each order within 30 minutes. You can resume from My orders. Unpaid orders may expire.'
                : 'Each grower will confirm their items. You can track them individually in My orders.'}
          </p>
          {complete.map((o) => (
            <div className="row wrap between line" key={o._id}>
              <strong>
                {o.crop} · {o.quantityKg} kg
              </strong>
              <OnlinePayment buyer order={o} />
              <small>#{o._id.slice(-6).toUpperCase()}</small>
            </div>
          ))}
          <Link className="action" to="/buyer/dashboard">
            Track orders <ArrowRight />
          </Link>
          <Link className="chip" to="/listings">
            Keep shopping
          </Link>
        </div>
      </div>
    );
  const all = rows.map((row) => {
    const l = quote.prices?.get(row.id);
    return {
      l,
      row,
      selected: !excluded.includes(row.id),
      invalid: !l?.farmerId || l.status !== 'available' || l.quantityKg < row.qty,
    };
  });
  const groups = new Map();
  for (const item of all) {
    const id = item.l?.farmerId?._id;
    if (!groups.has(id)) groups.set(id, []);
    groups.get(id).push(item);
  }
  const items = all.filter((item) => item.selected);
  const demo = items.some((x) => x.l?.demo);
  const mixed = demo && items.some((x) => x.l && !x.l.demo);
  const method = demo ? 'Demo checkout' : chosenMethod;
  const invalid = mixed || !items.length || items.some((x) => x.invalid);
  const produce = items.reduce((sum, { l, row }) => sum + (l ? subtotal(l, row.qty) : 0), 0);
  const fees = items.reduce((sum, { l }) => sum + Math.round((l?.deliveryFee || 0) * 100), 0);
  const unknown = items.filter((x) => x.l?.deliveryFee == null).length;
  const amount = money(produce + fees);
  const title = checkout ? 'Checkout' : wish ? 'Wishlist' : 'Your basket';
  async function place() {
    if (placing || invalid || busy || !address) return;
    setBusy(true);
    report('');
    const { label, ...deliveryAddress } = address;
    const payload = {
      items: items.map(({ l, row }) => ({
        listingId: row.id,
        quantityKg: row.qty,
        expectedPrice: l.pricePerKg,
        expectedDeliveryFee: l.deliveryFee ?? null,
      })),
      paymentMethod: method,
      deliveryAddress,
      ...(!direct && { cartRevision: revision }),
    };
    const signature = JSON.stringify(payload);
    if (attempt.current?.signature !== signature)
      attempt.current = { signature, key: crypto.randomUUID() };
    try {
      const { data } = await ordersApi.checkout(payload, attempt.current.key);
      done(data.orders);
      reload();
      window.scrollTo(0, 0);
    } catch (e) {
      report(
        e.response?.data?.message ||
          'Could not confirm the order. Check My orders or retry this checkout.',
      );
      if (e.response?.status === 409) {
        select(undefined);
        next(1);
        acknowledge(false);
        quote.retry();
        reload();
      }
    } finally {
      setBusy(false);
    }
  }
  const go = () => {
    if (!checkout) return navigate('/checkout?items=' + items.map((x) => x.row.id).join(','));
    if (step === 3) return place();
    next(step + 1);
    window.scrollTo(0, 0);
  };
  const button = (
    <button
      className="action"
      disabled={
        busy ||
        placing ||
        invalid ||
        (checkout && !address) ||
        (step === 3 && unknown > 0 && !acknowledged)
      }
      onClick={go}
    >
      {placing
        ? 'Placing orders…'
        : !checkout
          ? 'Checkout'
          : step === 1
            ? 'Continue to payment'
            : step === 2
              ? 'Review order'
              : demo
                ? 'Place demo order'
                : 'Place order'}{' '}
      <ArrowRight />
    </button>
  );
  return (
    <div className={'shell shopping shop-' + page}>
      {(checkout || (!wish && rows.length > 0)) && (
        <Link
          className="more"
          to={
            checkout
              ? direct
                ? '/listings/' + direct + '?qty=' + rows[0].qty
                : '/basket'
              : '/listings'
          }
        >
          <ArrowLeft />
          {checkout ? (direct ? 'Back to produce' : 'Back to basket') : 'Keep shopping'}
        </Link>
      )}
      <div className="row between wrap">
        <h1>{title}</h1>
        {!checkout && !wish && (
          <Link className="chip" to="/wishlist">
            <Heart size={18} />
            Wishlist ({saved.length})
          </Link>
        )}
      </div>
      {wish && drops.length > 0 && (
        <div className="row between wrap heading">
          <button
            className="chip"
            disabled={busy}
            onClick={() =>
              update({
                saved: saved.map((x) => ({
                  ...x,
                  price: drops.find((l) => l._id === x.id)?.pricePerKg ?? x.price,
                })),
              })
            }
          >
            Mark price drops as seen
          </button>
        </div>
      )}
      {demo && !wish && (
        <p className="notice" role="status">
          {mixed
            ? 'Select demo or real produce separately.'
            : 'Demo checkout · No payment or delivery. Use a test address.'}
        </p>
      )}
      {problem && (
        <div role="alert" className="notice">
          {problem} <Link to="/buyer/dashboard">My orders →</Link>
        </div>
      )}
      {!rows.length ? (
        <div className="notice">
          <h2>{wish ? 'Your wishlist is empty' : 'Your basket is empty'}</h2>
          <Link className="more" to="/listings">
            Explore the marketplace <ArrowRight />
          </Link>
        </div>
      ) : quote.problem ? (
        <div className="notice">
          <button onClick={quote.retry}>Retry price check</button>
        </div>
      ) : quote.loading ? (
        <div className="skeleton" role="status">
          Checking stock…
        </div>
      ) : (
        <div className={wish ? 'savedGrid' : 'shopGrid'}>
          <div className="stack">
            {checkout && (
              <>
                <ol className="steps" aria-label="Checkout steps">
                  {['Delivery', 'Payment', 'Review'].map((name, i) => (
                    <li key={name} aria-current={step === i + 1 ? 'step' : undefined}>
                      {i + 1}. {name}
                    </li>
                  ))}
                </ol>
                {step === 1 ? (
                  <div className="panel">
                    <h2>Delivery address</h2>
                    <AddressBook selected={address} onSelect={select} />
                  </div>
                ) : (
                  <div className="panel">
                    <div className="row between">
                      <b className="row">
                        <MapPin size={18} />
                        Deliver to
                      </b>
                      <button
                        disabled={placing}
                        aria-label="Edit delivery address"
                        onClick={() => next(1)}
                      >
                        Edit
                      </button>
                    </div>
                    <AddressText address={address} />
                  </div>
                )}
                {step === 2 && (
                  <div className="panel">
                    <h2>Payment method</h2>
                    {(demo
                      ? ['Demo checkout']
                      : [
                          'Cash on Delivery',
                          'Direct UPI Transfer',
                          'Bank Transfer',
                          ...(gateway.enabled ? ['Razorpay'] : []),
                        ]
                    ).map((m) => (
                      <label key={m} className="line row">
                        <input
                          type="radio"
                          name="method"
                          checked={m === method}
                          onChange={() => pay(m)}
                        />
                        {m === 'Razorpay'
                          ? 'Pay online · UPI and cards via Razorpay' +
                            (gateway.test ? ' (test mode)' : '')
                          : m}
                      </label>
                    ))}
                    <p>
                      {demo
                        ? 'No money will be collected.'
                        : method === 'Razorpay'
                          ? 'After placing your order, pay each item separately via Razorpay within 30 minutes. Any unquoted delivery fees are settled separately.'
                          : 'Pay each grower directly. No money is collected here.'}
                    </p>
                  </div>
                )}
                {step === 3 && (
                  <div className="panel">
                    <div className="row between">
                      <b className="row">
                        <CreditCard size={18} />
                        {method}
                      </b>
                      <button
                        disabled={placing}
                        aria-label="Edit payment method"
                        onClick={() => next(2)}
                      >
                        Edit
                      </button>
                    </div>
                    <p>
                      {demo
                        ? 'No money will be collected.'
                        : method === 'Razorpay'
                          ? 'Complete payment after placing the order.'
                          : 'Pay each grower directly.'}{' '}
                      {items.length > 1 && 'Each item is tracked separately.'}
                    </p>
                    {unknown > 0 && (
                      <label className="row feeNotice">
                        <input
                          type="checkbox"
                          checked={acknowledged}
                          onChange={(e) => acknowledge(e.target.checked)}
                        />
                        I understand unquoted delivery charges are extra and must be agreed with the
                        grower.
                      </label>
                    )}
                  </div>
                )}
              </>
            )}
            {(!checkout || step === 3 || invalid) &&
              [...groups].map(([id, group]) => (
                <div className="panel farmGroup" key={id || 'unavailable'}>
                  <div className="row between">
                    <b>{group[0].l?.farmerId?.name || 'Unavailable'}</b>
                    <small>{group[0].l?.farmerId?.location?.district}</small>
                  </div>
                  {group.map((item) => (
                    <Product
                      key={item.row.id}
                      item={item}
                      checkout={checkout}
                      wish={wish}
                      toggle={rows.length > 1 || !item.selected ? toggle : null}
                    />
                  ))}
                </div>
              ))}
            {!wish && !checkout && rows.length > 1 && (
              <button className="textAction" onClick={() => confirm(true)}>
                Clear basket
              </button>
            )}
          </div>
          {!wish && (
            <aside className="panel totalBox">
              <h2>Order summary</h2>
              <div className="row between">
                <span>Produce ({items.length})</span>
                <b>{money(produce)}</b>
              </div>
              <div className="row between">
                <span>Quoted delivery</span>
                <b>{money(fees)}</b>
              </div>
              {unknown > 0 && (
                <p className="feeNotice">
                  Delivery is extra for {unknown} item{unknown === 1 ? '' : 's'}. Agree on charges
                  with each grower.
                </p>
              )}
              <div className="row between line">
                <b>{unknown ? 'Subtotal' : 'Total'}</b>
                <strong>{amount}</strong>
              </div>
              {invalid && !mixed && (
                <p role="alert" className="changed">
                  {items.length
                    ? 'Review unavailable items before checkout.'
                    : 'Select at least one item.'}
                </p>
              )}
              <div className="buybar checkoutAction">
                <b>
                  {amount}
                  {unknown ? ' + fees' : ''}
                </b>
                {button}
              </div>
            </aside>
          )}
        </div>
      )}
      {clear && (
        <Dialog title="Clear basket?" close={() => confirm(false)}>
          <p>Wishlist items will stay saved.</p>
          <button
            className="action"
            disabled={busy}
            onClick={async () => {
              if (await update({ cart: [] })) confirm(false);
            }}
          >
            Remove all items
          </button>
        </Dialog>
      )}
    </div>
  );
}
