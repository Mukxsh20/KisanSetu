import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, MapPin, LocateFixed, ArrowRight } from 'lucide-react';
import { listingsApi, trendsApi, listingPages as pages, getInventoryVersion } from '../api/client';
import { useLanguage } from '../context/LanguageContext';
import { useShopping } from '../context/useShopping';
import cities from '../cities.json';
import { CityPicker, nearby } from './CityPicker';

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
  const w = useWords();
  const [district, setDistrict] = useState(() => read('ksDistrict', ''));
  const [city, setCity] = useState(() => {
    const saved = read('ksCity', '');
    return cities.find((c) => c.name === saved)?.name || '';
  });
  const [coords, setCoords] = useState(() => cities.find((c) => c.name === city)?.point || null);
  function pickCity(name) {
    choose('', cities.find((c) => c.name === name)?.point || null, name);
  }
  const [panel, show] = useState('');
  const [problem, setProblem] = useState('');
  const [areas, setAreas] = useState(null);
  const shopping = useShopping(show);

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
    if (panel !== 'location' || areas) return;
    trendsApi
      .getFilterMeta()
      .then((r) => setAreas(r.data.districts || []))
      .catch(() => {});
  }, [panel, areas]);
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
        nearest: city || (coords ? nearby(coords)[0].name : undefined),
        choose,
        coords,
        district,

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
          <small>GPS is used for this visit only.</small>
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
          <details>
            <summary>Other district</summary>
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
                {areas?.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </datalist>
              <button className="icon" aria-label="Use district">
                <ArrowRight />
              </button>
            </form>
          </details>
          {(district || coords) && (
            <button className="chip" onClick={() => choose('')}>
              Clear location
            </button>
          )}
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
    if (!open || query.trim().length < 2 || query === initial) return;
    const ctl = new AbortController();
    const timer = setTimeout(() => {
      if (query.trim())
        listingsApi
          .getListings({ search: query.trim(), limit: 6 }, ctl.signal)
          .then((r) => {
            if (!ctl.signal.aborted) setMatches([...new Set(r.data.listings.map((l) => l.crop))]);
          })
          .catch(() => {});
    }, 250);
    return () => {
      ctl.abort();
      clearTimeout(timer);
    };
  }, [query, open, initial]);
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
export function useListings(params) {
  const key = JSON.stringify(params);
  const [state, set] = useState({ listings: [], loading: true });
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const version = getInventoryVersion();
    const cached = pages.get(key);
    if (cached && cached.until > Date.now() && !attempt) {
      set(cached.data);
      return;
    }
    set({ listings: [], loading: true });
    listingsApi
      .getListings(JSON.parse(key), controller.signal)
      .then((r) => {
        if (!controller.signal.aborted) {
          set(r.data);
          if (version !== getInventoryVersion()) return;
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
