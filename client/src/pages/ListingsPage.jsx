import React, { useState, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Map, LayoutGrid, Columns2, SlidersHorizontal, X } from 'lucide-react';
import {
  useMarket,
  SearchBox,
  Place,
  categories,
  useListings,
  Results,
  Dialog,
  useWords,
} from '../components/Market';
import MandiFinder from '../components/MandiFinder';
import ListingCard from '../components/ListingCard';
import { useLanguage } from '../context/LanguageContext';
const GeoMap = lazy(() => import('../components/GeoMap'));
export default function ListingsPage() {
  const { t } = useLanguage(),
    w = useWords();
  const { local, coords, district, choose } = useMarket();
  const [params, set] = useSearchParams(),
    [drawer, open] = useState(false);
  const get = (k) => params.get(k) || '';
  const view = get('view') || 'grid',
    page = Number(get('page')) || 1;
  const filters = {
    harvestMonth: get('harvestMonth'),
    category: get('category'),
    search: get('search') || get('crop'),
    farmingType: get('farmingType'),
    onlyVerified: get('onlyVerified'),
    farmer: get('farmer'),
  };
  const active = Object.entries(filters).filter(([, v]) => v);
  function update(key, value) {
    const next = new URLSearchParams(params);
    next.delete('page');
    if (key === 'search') next.delete('crop');
    if (value) next.set(key, value);
    else next.delete(key);
    set(next);
  }
  const reset = () => {
    choose('');
    set({});
  };
  const radius = coords
    ? ['10', '25', '50', '100', '150', '250', '500', '1000', 'all'].includes(get('radius'))
      ? get('radius')
      : '100'
    : 'all';
  const nearby = coords && radius !== 'all';
  const sort =
    !nearby && get('sort') === 'distance'
      ? 'newest'
      : get('sort') || (nearby ? 'distance' : 'newest');
  React.useEffect(() => {
    if (page > 1) window.scrollTo(0, 0);
  }, [page]);
  const previous = React.useRef({ district, coords });
  React.useEffect(() => {
    if (previous.current.district !== district || previous.current.coords !== coords) {
      previous.current = { district, coords };
      if (page > 1 || get('radius')) update('radius', '');
    }
  }, [district, coords]);
  const changing = previous.current.district !== district || previous.current.coords !== coords;
  const data = useListings({
    ...(changing || nearby || district ? local : {}),
    ...Object.fromEntries(active),
    page: changing ? 1 : page,
    limit: 12,
    sort,
    maxDistanceKm: changing && coords ? '100' : nearby ? radius : undefined,
  });
  const [routes, setRoutes] = useState(null);
  const scope = JSON.stringify([
    coords,
    radius,
    data.listings.map((l) => [l._id, l.location?.geo?.coordinates]),
  ]);
  const comparison = routes?.scope === scope ? routes : null;
  const shown = [...data.listings];
  if (sort === 'delivery' && comparison)
    shown.sort(
      (a, b) =>
        (a.deliveryDays ?? Infinity) - (b.deliveryDays ?? Infinity) ||
        (comparison.byId[a._id]?.seconds ?? Infinity) -
          (comparison.byId[b._id]?.seconds ?? Infinity),
    );
  const farmer = filters.farmer && data.listings[0]?.farmerId;
  const controls = (
    <>
      <label>
        Category
        <select
          className="field"
          value={filters.category}
          onChange={(e) => update('category', e.target.value)}
        >
          <option value="">All produce</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        Harvest month
        <input
          className="field"
          type="month"
          value={filters.harvestMonth}
          onChange={(e) => update('harvestMonth', e.target.value)}
        />
      </label>
      <label>
        Farming method
        <select
          className="field"
          value={filters.farmingType}
          onChange={(e) => update('farmingType', e.target.value)}
        >
          <option value="">Any method</option>
          {['Organic', 'Natural', 'Conventional', 'Hydroponic'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="row">
        <input
          type="checkbox"
          checked={!!filters.onlyVerified}
          onChange={(e) => update('onlyVerified', e.target.checked ? 'true' : '')}
        />
        Verified growers only
      </label>
      <button className="chip" onClick={reset}>
        Reset filters
      </button>
    </>
  );
  return (
    <div className="shell market">
      <div className="row between wrap">
        <h1>{farmer?.name || t.marketplace}</h1>
        <Place />
      </div>
      <MandiFinder
        scope={scope}
        listings={data.listings}
        loading={data.loading}
        comparison={comparison}
        onResult={(result) => setRoutes({ scope, ...result })}
        radius={radius}
        change={(v) => update('radius', v)}
      />
      {farmer && (
        <p>
          {farmer.verified ? 'Verified grower · ' : ''}
          {farmer.location?.district} · {farmer.farmerDetails?.primaryCrops?.join(', ')}
        </p>
      )}
      <div className="row wrap toolbar">
        <SearchBox initial={filters.search} submit={(q) => update('search', q)} />
        <button className="chip" onClick={() => open(true)}>
          <SlidersHorizontal size={17} /> Filters
        </button>
        <select
          className="chip"
          aria-label="Sort results"
          value={sort}
          onChange={(e) => update('sort', e.target.value)}
        >
          <option value="newest">Newest</option>
          <option value="delivery">Fastest delivery</option>
          <option value="harvest">{t.freshest}</option>
          <option value="price_asc">{t.lowestPrice}</option>
          <option value="price_desc">{t.highestPrice}</option>
          {nearby && <option value="distance">{t.nearest}</option>}
        </select>
        <div className="row modes">
          {[
            ['grid', LayoutGrid],
            ['map', Map],
            ['split', Columns2],
          ].map(([mode, Icon]) => (
            <button
              className="icon"
              key={mode}
              aria-label={mode + ' view'}
              aria-pressed={mode === view}
              onClick={() => update('view', mode)}
            >
              <Icon />
            </button>
          ))}
        </div>
      </div>
      {drawer && (
        <Dialog drawer title="Filter produce" close={() => open(false)}>
          {controls}
          <button className="action" onClick={() => open(false)}>
            Show results {data.totalCount ?? ''}
          </button>
        </Dialog>
      )}
      <div className="row wrap summary">
        <span role="status">
          {data.loading ? 'Searching…' : data.error ? '' : (data.totalCount || 0) + ' listings'}
        </span>
        {active.map(([k, v]) => (
          <button className="chip" key={k} onClick={() => update(k, '')}>
            {k === 'farmer' ? 'Grower' : k === 'onlyVerified' ? 'Verified' : v}
            <X size={15} />
          </button>
        ))}
      </div>
      <Results data={data}>
        {!data.listings.length ? (
          <div className="notice">
            {w('No matching produce', 'कोई फसल नहीं मिली', 'ਕੋਈ ਫ਼ਸਲ ਨਹੀਂ ਮਿਲੀ')}{' '}
            {(active.length > 0 || coords || district) && (
              <button onClick={reset}>Clear filters</button>
            )}
          </div>
        ) : (
          <>
            <div className={view === 'split' ? 'split' : ''}>
              {view !== 'grid' && (
                <div className="map">
                  <Suspense fallback="Loading map…">
                    <GeoMap
                      listings={data.listings}
                      center={[22, 79]}
                      zoom={coords ? 8 : 5}
                      searchCoords={coords}
                      maxDistanceKm={nearby ? Number(radius) : null}
                    />
                  </Suspense>
                </div>
              )}
              {view !== 'map' && (
                <div className="products">
                  {shown.map((l) => (
                    <ListingCard comparison={comparison} key={l._id} listing={l} />
                  ))}
                </div>
              )}
            </div>
            {data.totalPages > 1 && (
              <div className="row pages">
                <button disabled={page <= 1} onClick={() => update('page', page - 1)}>
                  Previous
                </button>
                {page} / {data.totalPages}
                <button disabled={page >= data.totalPages} onClick={() => update('page', page + 1)}>
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </Results>
    </div>
  );
}
