import React, { useState, useEffect } from 'react';
import { useMarket } from './Market';
import { RoadComparison, yards } from './RoadComparison';
import RateBoard from './RateBoard';
import { nearby } from './CityPicker';
import { trendsApi } from '../api/client';

export default function MandiFinder({
  radius,
  change,
  scope,
  listings,
  loading,
  comparison,
  onResult,
}) {
  const { coords, choose, district } = useMarket();
  const [expanded, setExpanded] = useState(false),
    [selected, select] = useState(''),
    [reports, setReports] = useState(null);
  useEffect(() => {
    if (!expanded || reports !== null) return;
    const ctl = new AbortController();
    trendsApi
      .centres(ctl.signal)
      .then(({ data }) => setReports(data))
      .catch(() => {
        if (!ctl.signal.aborted) setReports(false);
      });
    return () => ctl.abort();
  }, [expanded, reports]);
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
    select('');
  }, [coords, district, radius]);
  return (
    <section className="mandiFinder" aria-label="Find mandis">
      <div className="finderControls">
        <button
          className="chip centresToggle"
          aria-expanded={expanded}
          onClick={() => {
            if (reports === false) setReports(null);
            setExpanded(!expanded);
          }}
        >
          Mandi centres ({matches.length}) {expanded ? '−' : '+'}
        </button>
        {coords && (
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
        )}
      </div>
      {coords && (
        <RoadComparison
          key={scope}
          matches={matches}
          coords={coords}
          listings={listings}
          loading={loading}
          result={comparison}
          onResult={(result) => {
            onResult(result);
            setExpanded(true);
          }}
        />
      )}
      {expanded && (
        <>
          {' '}
          {coords && !comparison && <small>Distances are straight-line estimates.</small>}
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
            {matches.map((c) => {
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
          {active && <RateBoard key={active.name} listings={[]} centre={active.name} />}
        </>
      )}
    </section>
  );
}
