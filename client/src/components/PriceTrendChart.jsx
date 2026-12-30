import React, { useState } from 'react';

export default function PriceTrendChart({
  trends,
  benchmarkPrice,
  currentPrice,
  crop,
  district,
  fairPriceFloor,
}) {
  const [selected, select] = useState(null);
  const last = trends.length - 1;
  const index = Math.min(selected ?? last, last);
  const point = trends[index];
  const references = [
    ['Benchmark', benchmarkPrice, '#356335'],
    ['70% threshold', fairPriceFloor, '#a13723'],
  ].filter(([, price]) => price > 0);
  const prices = [...trends.map((t) => t.avgPrice), ...references.map(([, price]) => price)];
  const low = Math.min(...prices);
  const span = Math.max(...prices) - low || 1;
  const x = (i) => (last ? 8 + (344 * i) / last : 180);
  const y = (price) => 128 - (116 * (price - low)) / span;
  const summary = point.date + ' · ₹' + point.avgPrice + '/kg';
  function inspect(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const fraction = (((event.clientX - box.left) * 360) / box.width - 8) / 344;
    select(Math.round(Math.min(1, Math.max(0, fraction)) * last));
  }
  return (
    <div className="priceGraph">
      <div className="row wrap">
        {references.map(([label, price, color]) => (
          <span key={label} style={{ color }}>
            {label} ₹{price}/kg
          </span>
        ))}
      </div>
      <svg
        viewBox="0 0 360 140"
        width="100%"
        role="img"
        aria-label={
          crop +
          ' average mandi prices in ' +
          district +
          ', ' +
          trends[0].date +
          ' to ' +
          trends[last].date
        }
        onPointerMove={inspect}
        onPointerDown={inspect}
      >
        {references.map(([label, price, color]) => (
          <line
            key={label}
            x1="8"
            x2="352"
            y1={y(price)}
            y2={y(price)}
            stroke={color}
            strokeDasharray="5 4"
          />
        ))}
        <polyline
          points={trends.map((t, i) => x(i) + ',' + y(t.avgPrice)).join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx={x(index)} cy={y(point.avgPrice)} r="5" fill="currentColor" />
      </svg>
      {last > 0 && (
        <>
          <div className="row between">
            <span>{trends[0].date}</span>
            <span>{trends[last].date}</span>
          </div>
          <input
            type="range"
            style={{ width: '100%', height: 44, accentColor: '#356335' }}
            min="0"
            max={last}
            value={index}
            aria-label="Price report date"
            aria-valuetext={summary}
            onChange={(e) => select(Number(e.target.value))}
          />
        </>
      )}
      <b>{summary}</b>
      <p>
        Range ₹{point.minPrice}–₹{point.maxPrice}/kg · Farm price ₹{currentPrice}/kg
      </p>
      {currentPrice > 0 && currentPrice < fairPriceFloor && (
        <p className="changed">This price is below 70% of the district benchmark.</p>
      )}
    </div>
  );
}
