import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, MapPin, LocateFixed, ArrowRight, ShoppingBasket, Trash2 } from 'lucide-react';
import { listingsApi, trendsApi } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useShopping } from '../context/useShopping';
import cities from '../cities.json';
import { CityPicker, nearby } from './MandiFinder';
import { useAuth } from '../context/AuthContext';

export const categories = [
  'Vegetables',
  'Fruits',
  'Grains',
  'Pulses',
  'Spices',
  'Oilseeds',
  'Dairy & Other',
];
const Context = createContext();
export const useMarket = () => useContext(Context);
export function useWords() {
  const { lang } = useLanguage();
  return (en, hi, pa) => ({ en, hi, pa })[lang] || en;
}
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function Dialog({ title, close, children, drawer = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current,
      previous = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      el.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={drawer ? 'sheet drawer' : 'sheet'}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <div className="row between">
          <h2>{title}</h2>
          <button type="button" className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function MarketProvider({ children }) {
  const { user } = useAuth(),
    w = useWords();
  const [district, setDistrict] = useState(() => read('ksDistrict', ''));
  const [city, setCity] = useState(
    () => cities.find((c) => c.name === read('ksCity', ''))?.name || '',
  );
  const [coords, setCoords] = useState(() => cities.find((c) => c.name === city)?.point || null);
  function pickCity(name) {
    choose('', cities.find((c) => c.name === name)?.point || null, name);
  }
  const [panel, show] = useState('');
  const [problem, setProblem] = useState('');
  const [areas, setAreas] = useState([]);
  const shopping = useShopping(show);
  const { cart, remove } = shopping;
  function choose(area, point = null, name = '') {
    localStorage.setItem('ksCity', JSON.stringify(name));
    setCity(name);
    localStorage.setItem('ksDistrict', JSON.stringify(area));
    setDistrict(area);
    setCoords(point);
    show('');
    setProblem('');
  }
  useEffect(() => {
    trendsApi
      .getFilterMeta()
      .then((r) => setAreas(r.data.districts || []))
      .catch(() => {});
  }, []);
  const place =
    city ||
    (coords
      ? w('Near me', 'मेरे पास', 'ਮੇਰੇ ਨੇੜੇ')
      : district || w('All India', 'पूरा भारत', 'ਸਾਰਾ ਭਾਰਤ'));
  return (
    <Context.Provider
      value={{
        show,
        ...shopping,
        place,
        city,
        pickCity,
        nearest: coords ? nearby(coords)[0].name : undefined,
        choose,
        coords,
        district,
        areas,
        local: coords
          ? { near: coords.join(','), maxDistanceKm: 100, sort: 'distance' }
          : district
            ? { district }
            : {},
      }}
    >
      {children}
      {shopping.error && (
        <div role="alert" className="syncWarning">
          {shopping.error} <button onClick={shopping.reload}>Reload</button>
          <button aria-label="Dismiss" onClick={() => shopping.warn('')}>
            <X />
          </button>
        </div>
      )}
      {panel === 'location' && (
        <Dialog title={w('Choose location', 'स्थान चुनें', 'ਸਥਾਨ ਚੁਣੋ')} close={() => show('')}>
          <CityPicker city={city} pick={pickCity} />
          <p>Browse by city, district or GPS. GPS is used for this visit only.</p>
          <button
            className="action"
            onClick={() => {
              if (!navigator.geolocation) return setProblem('Choose a district instead.');
              navigator.geolocation.getCurrentPosition(
                (p) => choose('', [p.coords.longitude, p.coords.latitude]),
                () => setProblem('Location unavailable. Choose a district below.'),
                { timeout: 10000 },
              );
            }}
          >
            <LocateFixed />
            Use my location
          </button>
          {problem && <p role="alert">{problem}</p>}
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              choose(e.target.area.value.trim());
            }}
          >
            <input
              className="field"
              name="area"
              required
              aria-label="District"
              list="areas"
              placeholder="Type a district"
            />
            <datalist id="areas">
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </datalist>
            <button className="icon" aria-label="Use district">
              <ArrowRight />
            </button>
          </form>
          <div className="row wrap">
            {[
              '',
              ...new Set(
                [
                  user?.location?.district,
                  'Pune',
                  'Nashik',
                  'Shimla',
                  'Karnal',
                  'Varanasi',
                  ...areas,
                ].filter(Boolean),
              ),
            ].map((a) => (
              <button key={a} className="chip" onClick={() => choose(a)}>
                {a || 'All India'}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {panel === 'cart' && (
        <Dialog drawer title={w('Your basket', 'आपकी टोकरी', 'ਤੁਹਾਡੀ ਟੋਕਰੀ')} close={() => show('')}>
          {!cart.length ? (
            <p>Your basket is empty.</p>
          ) : (
            <>
              <p>Review quantities, delivery charges and stock before placing your orders.</p>
              {cart.map((x) => (
                <div key={x.id} className="row between line">
                  <Link to={'/listings/' + x.id + '?qty=' + x.qty} onClick={() => show('')}>
                    <b>
                      {x.crop} · {x.qty} kg
                    </b>
                    <br />₹{(x.price * x.qty).toFixed(2)} · View produce →
                  </Link>
                  <button
                    className="icon"
                    aria-label={'Remove ' + x.crop}
                    onClick={() => remove(x.id)}
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
              <strong>
                Produce subtotal ₹{cart.reduce((sum, x) => sum + x.qty * x.price, 0).toFixed(2)}
              </strong>
            </>
          )}
          <Link className="action" to="/basket" onClick={() => show('')}>
            Review basket <ArrowRight />
          </Link>
          <Link className="chip" to="/wishlist" onClick={() => show('')}>
            Wishlist ({shopping.saved.length})
          </Link>
          <Link className="chip" to="/listings" onClick={() => show('')}>
            Browse produce <ShoppingBasket />
          </Link>
        </Dialog>
      )}
    </Context.Provider>
  );
}
export function SearchBox({ initial = '', submit }) {
  const navigate = useNavigate(),
    w = useWords();
  const [query, setQuery] = useState(initial),
    [open, setOpen] = useState(false),
    [matches, setMatches] = useState([]);
  const recent = read('ksSearch', []);
  useEffect(() => setQuery(initial), [initial]);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (query.trim())
        listingsApi
          .getListings({ search: query.trim(), limit: 6 })
          .then((r) => {
            if (active) setMatches([...new Set(r.data.listings.map((l) => l.crop))]);
          })
          .catch(() => {});
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);
  function go(value) {
    const term = value.trim();
    if (term)
      localStorage.setItem(
        'ksSearch',
        JSON.stringify([term, ...recent.filter((x) => x !== term)].slice(0, 5)),
      );
    setQuery(term);
    setOpen(false);
    if (submit) submit(term);
    else navigate('/listings?search=' + encodeURIComponent(term));
  }
  const items = query ? matches : recent;
  return (
    <form
      role="search"
      className="finder"
      onSubmit={(e) => {
        e.preventDefault();
        go(query);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false);
      }}
    >
      <Search />
      <input
        aria-label="Search produce"
        autoComplete="off"
        placeholder={w('Search crops or districts', 'फसल या ज़िला खोजें', 'ਫ਼ਸਲ ਜਾਂ ਜ਼ਿਲ੍ਹਾ ਲੱਭੋ')}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setMatches([]);
        }}
        onFocus={() => setOpen(true)}
      />
      <button className="action">{w('Search', 'खोजें', 'ਖੋਜੋ')}</button>
      {open && items.length > 0 && (
        <div className="choices">
          <small>{query ? 'Suggestions' : 'Recent searches'}</small>
          {items.map((item) => (
            <button
              type="button"
              key={item}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(item)}
            >
              {item}
            </button>
          ))}
        </div>
      )}
    </form>
  );
}
export function Place() {
  const { show, place } = useMarket();
  return (
    <button
      className="row place"
      aria-label={'Choose location: ' + place}
      onClick={() => show('location')}
    >
      <MapPin size={17} />
      {place}
    </button>
  );
}
const pages = new Map();
export function useListings(params) {
  const key = JSON.stringify(params);
  const [state, set] = useState({ listings: [], loading: true });
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const cached = pages.get(key);
    set(
      cached && cached.until > Date.now() && !attempt
        ? cached.data
        : { listings: [], loading: true },
    );
    listingsApi
      .getListings(JSON.parse(key), controller.signal)
      .then((r) => {
        if (!controller.signal.aborted) {
          set(r.data);
          if (pages.size >= 12) pages.delete(pages.keys().next().value);
          pages.set(key, { until: Date.now() + 15000, data: r.data });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) set({ listings: [], error: true });
      });
    return () => controller.abort();
  }, [key, attempt]);
  return { ...state, retry: () => retry(attempt + 1) };
}
export function Results({ data, children }) {
  if (data.loading)
    return (
      <div className="products" aria-label="Loading produce" role="status">
        {[1, 2, 3, 4].map((i) => (
          <div className="skeleton" key={i} />
        ))}
      </div>
    );
  if (data.error)
    return (
      <div className="notice" role="alert">
        Couldn’t load produce. <button onClick={data.retry}>Try again</button>
      </div>
    );
  return children;
}
