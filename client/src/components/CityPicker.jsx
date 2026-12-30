import React from 'react';
import cities from '../cities.json';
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
