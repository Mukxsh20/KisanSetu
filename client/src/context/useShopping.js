import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { shoppingApi, sandbox } from '../api/client';

const store = sandbox ? sessionStorage : localStorage;
const empty = { cart: [], saved: [], addresses: [], revision: 0 };
function local(key) {
  try {
    return JSON.parse(store.getItem(key)) || {};
  } catch {
    return {};
  }
}
function merge(rows, extra) {
  return [...rows, ...extra.filter((item) => !rows.some((x) => x.id === item.id))];
}
export function useShopping(show) {
  const navigate = useNavigate();
  const { user, loading, isBuyer } = useAuth();
  const key = isBuyer ? user._id : 'guest';
  const [data, set] = useState(null),
    [busy, setBusy] = useState(false),
    [error, warn] = useState('');
  const [drops, setDrops] = useState([]);
  const [wishlistQuote, quoteWishlist] = useState({});
  const [attempt, retry] = useState(0);
  const [tick, refresh] = useState(0);
  const current = useRef(0);
  const lock = useRef(false);
  const ready = !loading && data?.key === key;
  const { cart, saved, addresses, revision } = ready ? data : empty;
  const { pathname } = useLocation();
  const pauseAlerts = pathname === '/checkout' || pathname === '/addresses';
  const lastQuote = useRef(null);
  const watch = JSON.stringify(saved.map((x) => [x.id, x.price]));
  useEffect(() => {
    const prices = new Map(JSON.parse(watch));
    if (!prices.size) {
      lastQuote.current = null;
      quoteWishlist({});
      setDrops([]);
      return;
    }
    if (pauseAlerts) return;
    const ctl = new AbortController();
    let active = true,
      pending = false;
    const ids = [...prices.keys()].join(',');
    async function check() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const { data } = await shoppingApi.quote([...prices.keys()], ctl.signal);
        if (active) lastQuote.current = { watch, key, attempt, at: Date.now() };
        if (active) quoteWishlist({ ids, prices: new Map(data.listings.map((l) => [l._id, l])) });
        if (active)
          setDrops(
            data.listings.filter(
              (l) => l.status === 'available' && l.pricePerKg < prices.get(l._id),
            ),
          );
      } catch {
        if (active) quoteWishlist({ ids, problem: true });
      } finally {
        pending = false;
      }
    }
    const last = lastQuote.current;
    if (
      !last ||
      last.watch !== watch ||
      last.key !== key ||
      last.attempt !== attempt ||
      Date.now() - last.at > 30000
    )
      check();
    const timer = setInterval(check, 120000);
    document.addEventListener('visibilitychange', check);
    return () => {
      active = false;
      clearInterval(timer);
      ctl.abort();
      document.removeEventListener('visibilitychange', check);
    };
  }, [watch, key, attempt, pauseAlerts]);
  function reload() {
    refresh((n) => n + 1);
  }
  useEffect(() => {
    if (loading) return;
    const id = ++current.current;
    show('');
    warn('');
    setBusy(true);
    lock.current = true;
    async function load() {
      const legacy = local('ksBaskets');
      const guest = { ...empty, ...local('ksGuest') };
      guest.cart = merge(guest.cart, legacy.guest || []);
      if (key === 'guest') {
        set({ ...guest, key });
        return;
      }
      const response = await shoppingApi.load();
      if (current.current !== id) return;
      let account = response.data;
      const cart = merge(merge(account.cart, legacy[key] || []), guest.cart);
      const saved = merge(account.saved, guest.saved);
      if (cart.length > 50 || saved.length > 50) {
        warn(
          'Your guest items are still on this device. Make room in your basket or wishlist and refresh to import them.',
        );
      } else if (cart.length !== account.cart.length || saved.length !== account.saved.length) {
        account = (await shoppingApi.save({ cart, saved, revision: account.revision })).data;
      }
      if (current.current !== id) return;
      if (cart.length <= 50 && saved.length <= 50) {
        delete legacy.guest;
        delete legacy[key];
        store.setItem('ksBaskets', JSON.stringify(legacy));
        store.removeItem('ksGuest');
      }
      set({ ...account, key });
    }
    load()
      .catch(() => {
        if (id === current.current) warn('Could not sync shopping data. Please retry.');
      })
      .finally(() => {
        if (id === current.current) {
          setBusy(false);
          lock.current = false;
        }
      });
    return () => {
      current.current++;
    };
  }, [key, loading, tick]);
  async function update(fields) {
    if (lock.current || !ready) return false;
    if (fields.cart?.length > 50 || fields.saved?.length > 50) {
      warn('You can keep up to 50 listings in each list.');
      return false;
    }
    const id = current.current;
    lock.current = true;
    setBusy(true);
    warn('');
    try {
      let next;
      if (key === 'guest') {
        next = { ...data, ...fields };
        store.setItem('ksGuest', JSON.stringify({ cart: next.cart, saved: next.saved }));
        const old = local('ksBaskets');
        delete old.guest;
        store.setItem('ksBaskets', JSON.stringify(old));
      } else next = (await shoppingApi.save({ revision, ...fields })).data;
      if (id !== current.current) return false;
      set({ ...next, key });
      return true;
    } catch (e) {
      if (id === current.current) {
        if (e.response?.status === 409) {
          try {
            const fresh = await shoppingApi.load();
            if (id === current.current) set({ ...fresh.data, key });
          } catch {}
        }
        warn(e.response?.data?.message || 'Could not save changes. Please retry.');
      }
      return false;
    } finally {
      if (id === current.current) {
        lock.current = false;
        setBusy(false);
      }
    }
  }
  function row(l, qty) {
    return { id: l._id, crop: l.crop, price: l.pricePerKg, qty };
  }
  async function add(l, qty = 1) {
    const item = row(l, qty);
    if (
      await update({
        cart: cart.some((x) => x.id === item.id)
          ? cart.map((x) => (x.id === item.id ? item : x))
          : [...cart, item],
      })
    )
      navigate('/basket');
  }
  function favorite(l) {
    return update({
      saved: saved.some((x) => x.id === l._id)
        ? saved.filter((x) => x.id !== l._id)
        : [...saved, row(l, 1)],
    });
  }
  return {
    drops,
    wishlistQuote: {
      ...wishlistQuote,
      loading: wishlistQuote.ids !== saved.map((x) => x.id).join(','),
      retry: () => {
        quoteWishlist({});
        retry((n) => n + 1);
      },
    },
    cart,
    saved,
    addresses,
    revision,
    ready,
    busy,
    error,
    warn,
    reload,
    update,
    add,
    favorite,
    remove: (id) => update({ cart: cart.filter((x) => x.id !== id) }),
  };
}
