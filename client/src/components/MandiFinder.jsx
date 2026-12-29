import React, { useState, useEffect } from 'react';
import { useMarket } from './Market';
import { RoadComparison, yards } from './RoadComparison';
import RateBoard from './RateBoard';
import cities from '../cities.json';
import { trendsApi } from '../api/client';

export function distance([x, y], [lng, lat]) {
  const rad = Math.PI / 180;
  const a =
    Math.sin(((lat - y) * rad) / 2) ** 2 +
    Math.cos(y * rad) * Math.cos(lat * rad) * Math.sin(((lng - x) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}
export function nearby(point) {
  return cities
    .map((c) => ({ ...c, km: point ? distance(point, c.point) : null }))
    .sort((a, b) => a.km - b.km);
}
export function CityPicker({ city, pick }) {
  return (
    <label>
      Nearest city
      <select className="field" value={city || ''} onChange={(e) => pick(e.target.value)}>
        <option value="">Choose a city</option>
        {cities.map((c) => (
          <option key={c.name} value={c.name}>
            {c.name} · {c.state}
          </option>
        ))}
      </select>
    </label>
  );
}
export default function MandiFinder({
  radius,
  change,
  scope,
  listings,
  loading,
  comparison,
  onResult,
}) {
  const { city, coords, choose, pickCity, show, district } = useMarket();
  const [more, setMore] = useState(false),
    [selected, select] = useState(''),
    [reports, setReports] = useState(null);
  useEffect(() => {
    const ctl = new AbortController();
    trendsApi
      .centres(ctl.signal)
      .then(({ data }) => setReports(data))
      .catch(() => {
        if (!ctl.signal.aborted) setReports(false);
      });
    return () => ctl.abort();
  }, []);
  const all = nearby(coords);
  const seen = new Set();
  const matches = all.filter((c) => {
    if (district && ![c.name, c.district].some((n) => n.toLowerCase() === district.toLowerCase()))
      return false;
    if (radius !== 'all' && c.km > Number(radius)) return false;
    const key = JSON.stringify([c.state, c.district]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (!coords && reports) {
    const hasReport = (c) =>
      Number(reports.some((r) => r.state === c.state && r.district === c.district));
    matches.sort((a, b) => hasReport(b) - hasReport(a));
  }
  const time = (c) => comparison?.byId[c.name]?.seconds ?? Infinity;
  if (comparison) matches.sort((a, b) => time(a) - time(b));
  const active = matches.find((c) => c.name === selected);
  useEffect(() => {
    setMore(false);
    select('');
  }, [coords, district, radius]);
  return (
    <section className="mandiFinder" aria-label="Find mandis">
      <div className="finderControls">
        <CityPicker
          city={city}
          pick={(name) => {
            pickCity(name);
            change('');
          }}
        />
        <label>
          Distance
          <select className="field" value={radius} onChange={(e) => change(e.target.value)}>
            {[10, 25, 50, 100, 150, 250, 500, 1000].map((n) => (
              <option key={n} value={n} disabled={!coords}>
                {n} km
              </option>
            ))}
            <option value="all">Pan India</option>
          </select>
        </label>
        <button className="chip" onClick={() => show('location')}>
          Use location
        </button>
        {(district || coords) && (
          <button
            className="chip"
            onClick={() => {
              choose('');
              change('');
            }}
          >
            Clear location
          </button>
        )}
      </div>
      <p>
        {coords
          ? (city ? 'From ' + city : 'Nearest city · ' + all[0].name) +
            ' · Approximate straight-line distances to city centres and farms. Check delivery times with the grower.'
          : district
            ? 'Showing ' + district + ' district. Clear location to browse Pan India.'
            : 'Choose your city or use GPS to see nearby mandis and produce first.'}
      </p>
      {coords && (
        <RoadComparison
          key={scope}
          matches={matches}
          coords={coords}
          listings={listings}
          loading={loading}
          result={comparison}
          onResult={onResult}
        />
      )}
      <h2>Mandi centres ({matches.length})</h2>
      {reports === false && (
        <p role="alert">Market reports unavailable. Open a centre to retry its rates.</p>
      )}
      {!matches.length && (
        <p>
          No centres in this area.{' '}
          <button
            className="chip"
            onClick={() => {
              if (district) choose('');
              change('all');
            }}
          >
            Search Pan India
          </button>
        </p>
      )}
      <div className="centreGrid">
        {matches.slice(0, more ? matches.length : 3).map((c) => {
          const report = reports?.find((r) => r.state === c.state && r.district === c.district);
          return (
            <button
              key={c.name}
              aria-pressed={active?.name === c.name}
              onClick={() => select(active?.name === c.name ? '' : c.name)}
            >
              <strong>
                {c.name}
                {!comparison && c.km !== null ? ' · ' + Math.round(c.km) + ' km' : ''}
              </strong>
              {comparison && (
                <span className="routeEstimate">
                  {yards[c.name]?.name || 'City centre'} ·{' '}
                  {comparison.byId[c.name]?.label || 'Road route unavailable'}
                </span>
              )}
              <small>
                {c.district} district · {c.state}
              </small>
              <span>
                {report
                  ? (report.markets.slice(0, 2).join(', ') || 'District report available') +
                    (report.markets.length > 2 ? ' +' + (report.markets.length - 2) : '')
                  : reports === null
                    ? 'Loading…'
                    : reports
                      ? 'No report in the last 7 days'
                      : 'Check rates'}
              </span>
              <b>{active?.name === c.name ? 'Hide rates ↑' : 'District rates ↓'}</b>
            </button>
          );
        })}
      </div>
      {matches.length > 3 && (
        <button
          className="chip"
          onClick={() => {
            setMore(!more);
            select('');
          }}
        >
          {more ? 'Show fewer' : 'Show all ' + matches.length + ' centres'}
        </button>
      )}
      {active && <RateBoard key={active.name} listings={[]} centre={active.name} />}
    </section>
  );
}
