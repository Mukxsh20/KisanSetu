import React, { useState } from 'react';
import cities from '../cities.json';

// Approximate public market entrances. Keep the name visible when a district has multiple yards.
export const yards = {
  Pune: { name: 'Gultekdi Market Yard', point: [73.866659, 18.488874] },
  Delhi: { name: 'Azadpur Mandi', point: [77.170804, 28.71278] },
  Mumbai: { name: 'Vashi APMC Fruit & Vegetable Market', point: [73.0118132, 19.0754565] },
};
const endpoint = (import.meta.env.VITE_OSRM_URL || 'https://router.project-osrm.org').replace(
  /\/$/,
  '',
);
const valid = (p) =>
  Array.isArray(p) &&
  p.length === 2 &&
  p.every(Number.isFinite) &&
  Math.abs(p[0]) <= 180 &&
  Math.abs(p[1]) <= 90;
const key = (p) => p.map((n) => n.toFixed(3)).join(',');
const cache = new Map();
let available = 0;
async function matrix(origins, destination) {
  const coordinates = [...origins, destination].join(';');
  const sources = origins.map((_, i) => i).join(';');
  const url =
    endpoint +
    '/table/v1/driving/' +
    coordinates +
    '?sources=' +
    sources +
    '&destinations=' +
    origins.length +
    '&annotations=distance,duration';
  if (cache.has(url)) return cache.get(url);
  const start = Math.max(Date.now(), available);
  available = start + 1100;
  if (start > Date.now()) await new Promise((done) => setTimeout(done, start - Date.now()));
  const res = await fetch(url, {
    credentials: 'omit',
    referrerPolicy: 'origin',
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Error('Routing unavailable');
  const data = await res.json();
  if (data.code !== 'Ok' || !data.distances || !data.durations) throw Error('Invalid route');
  const results = origins.map((origin, i) => {
    const meters = data.distances[i]?.[0],
      seconds = data.durations[i]?.[0];
    if (
      !Number.isFinite(meters) ||
      !Number.isFinite(seconds) ||
      meters < 0 ||
      seconds < 0 ||
      data.sources?.[i]?.distance > 2000 ||
      data.destinations?.[0]?.distance > 2000
    )
      return null;
    if (seconds === 0 || meters === 0) return { label: 'Same map point · time unknown' };
    const min = Math.ceil(seconds / 60);
    return {
      seconds,
      label:
        (meters / 1000).toFixed(1) +
        ' km by road · ' +
        (min >= 60 ? Math.floor(min / 60) + ' hr ' : '') +
        (min % 60 ? (min % 60) + ' min' : '') +
        ' drive',
    };
  });
  if (cache.size >= 16) cache.delete(cache.keys().next().value);
  cache.set(url, results);
  return results;
}
export function RoadComparison({ matches, coords, listings, loading, onResult, result }) {
  const [busy, setBusy] = useState(false);
  async function compare() {
    setBusy(true);
    const points = [
      ...matches.map((c) => [c.name, (yards[c.name] || c).point]),
      ...listings.map((l) => [l._id, l.location?.geo?.coordinates]),
    ].filter(([, p]) => valid(p));
    const dest = key(coords);
    const unique = [...new Set(points.map(([, p]) => key(p)))].filter((p) => p !== dest);
    const routes = new Map([[dest, { label: 'Same map point · time unknown' }]]);
    let error = false;
    try {
      for (let i = 0; i < unique.length; i += 70) {
        const chunk = unique.slice(i, i + 70);
        const values = await matrix(chunk, dest);
        chunk.forEach((id, j) => routes.set(id, values[j]));
      }
    } catch {
      error = true;
    } finally {
      setBusy(false);
    }
    const start = Date.now();
    const clock = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
    });
    for (const [id, route] of routes) {
      if (route?.seconds)
        routes.set(id, {
          ...route,
          label: route.label + ' · Arrival ' + clock.format(start + route.seconds * 1000) + ' IST',
        });
    }
    onResult({
      departed: clock.format(start),
      error,
      byId: Object.fromEntries(points.map(([id, p]) => [id, routes.get(key(p))])),
    });
  }
  const fastest = listings
    .filter((l) => result?.byId[l._id]?.seconds)
    .sort((a, b) => result.byId[a._id].seconds - result.byId[b._id].seconds)[0];
  return (
    <div className="roadPanel">
      <button className="chip" disabled={busy || loading} onClick={compare}>
        {busy ? 'Calculating routes…' : result ? 'Refresh road times' : 'Compare road times'}
      </button>
      <small>
        Shares rounded locations (about 100 m) with <a href="https://project-osrm.org/">OSRM</a> for
        this comparison. ©{' '}
        <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.
      </small>
      {fastest && (
        <p>
          <strong>
            Shortest farm drive on this page · {fastest.farmerId?.name} ({fastest.crop})
          </strong>
          <br />
          {result.byId[fastest._id].label}
        </p>
      )}
      <p role="status">
        {result && <>Estimated arrivals assume departure at {result.departed} IST. </>}
        {result?.error ? 'Some routes could not be loaded. Retry later. ' : ''}
        {result
          ? 'Centres with routes are ordered by drive time. Farm routes cover this page. '
          : ''}
        Drive times exclude traffic, packing and stops. Sort by Fastest delivery to compare seller
        estimates. Mandis do not offer confirmed delivery here.
      </p>
    </div>
  );
}
export function Delivery({ listing, comparison }) {
  const { deliveryDays: days, location } = listing;
  const point = location?.geo?.coordinates;
  const proxy = valid(point) && cities.some((c) => key(c.point) === key(point));
  const route = comparison?.byId[listing._id];
  return (
    <div className="deliveryNote">
      {days ? (
        <strong>
          Delivery estimate · {days} {days === 1 ? 'day' : 'days'}
        </strong>
      ) : (
        <span>Delivery time unconfirmed</span>
      )}
      {comparison && (
        <span>
          {route
            ? (proxy ? 'City centre' : 'Listing location') + ' · ' + route.label
            : 'Road route unavailable'}
        </span>
      )}
    </div>
  );
}
