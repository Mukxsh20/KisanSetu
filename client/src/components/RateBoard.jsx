import React, { useState, useEffect } from 'react';
import { trendsApi } from '../api/client';
function Quote({ listing, prices }) {
  const data = prices && { mandi: prices[listing._id] };
  if (!data) return <td>…</td>;
  const m = data.mandi;
  return (
    <td>
      ₹{m?.price ?? listing.districtBenchmarkPrice}/kg
      <small>
        {m ? (
          <>
            <a href="https://data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070">AGMARKNET</a> ·{' '}
            {new Date(m.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })}
            {m.stale ? ' · Stale' : ''}
          </>
        ) : (
          'Estimate'
        )}
      </small>
    </td>
  );
}
import { useLanguage } from '../context/LanguageContext';
import cities from '../cities.json';
import { useMarket, useWords } from './Market';
export default function RateBoard({ listings, centre }) {
  const { nearest, district } = useMarket();
  const [preferred, setPreferred] = useState(() => {
    try {
      return cities.find((c) => c.name === localStorage.getItem('ksRatesCity'))?.name || '';
    } catch {
      return '';
    }
  });
  const [failed, setFailed] = useState(false);
  const city =
    centre ||
    preferred ||
    nearest ||
    (district ? cities.find((c) => c.name.toLowerCase() === district.toLowerCase())?.name : 'Pune');
  const [prices, setPrices] = useState(null);
  const [market, setMarket] = useState(null);
  const [expanded, expand] = useState(false);
  useEffect(() => {
    setMarket(null);
    setFailed(false);
    expand(false);
    if (!city) {
      setMarket([]);
      return;
    }
    const controller = new AbortController();
    trendsApi
      .board(undefined, controller.signal, city)
      .then(({ data }) => {
        if (!controller.signal.aborted) setMarket(data.rows);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFailed(true);
          setMarket([]);
        }
      });
    return () => controller.abort();
  }, [city]);
  const latest = market?.[0];
  const ids = listings
    .filter((l) => l.districtBenchmarkPrice > 0)
    .slice(0, 5)
    .map((l) => l._id)
    .join(',');
  useEffect(() => {
    if (!ids) return;
    setPrices(null);
    const controller = new AbortController();
    trendsApi
      .board(ids, controller.signal)
      .then((r) => {
        if (!controller.signal.aborted) setPrices(r.data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPrices({});
      });
    return () => controller.abort();
  }, [ids]);
  const { t } = useLanguage(),
    w = useWords();
  return (
    <section id="rates">
      <h2>{t.rates}</h2>
      {!centre && (
        <label className="rateLocation">
          {w('Mandi location', 'मंडी स्थान', 'ਮੰਡੀ ਦੀ ਥਾਂ')}
          <select
            className="field"
            value={preferred}
            onChange={(e) => {
              const value = e.target.value;
              setPreferred(value);
              try {
                localStorage.setItem('ksRatesCity', value);
              } catch {
                /* Current visit only */
              }
            }}
          >
            <option value="">Follow marketplace · {nearest || district || 'Pune'}</option>
            {cities.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} · {c.state}
              </option>
            ))}
          </select>
        </label>
      )}
      {!latest && (
        <p role="status">
          {failed
            ? 'Unable to load mandi rates. Please try again.'
            : market
              ? 'No official rates available for ' + (city || district) + ' yet.'
              : 'Loading mandi prices…'}
        </p>
      )}
      <p>
        {w(
          'AGMARKNET district averages use reported modal prices per kg. Dates show the trading day. Rates older than seven days are marked stale. Estimates use stored or default prices.',
          'AGMARKNET से जिले के औसत भाव प्रति किलो। अन्य भाव अनुमानित हैं।',
          'AGMARKNET ਦੇ ਜ਼ਿਲ੍ਹਾ ਔਸਤ ਭਾਅ ਪ੍ਰਤੀ ਕਿਲੋ। ਹੋਰ ਭਾਅ ਅਨੁਮਾਨ ਹਨ।',
        )}
      </p>
      {latest && (
        <div className="marketReport">
          <div className="row between wrap">
            <h3>
              {latest.district}, {latest.state}
            </h3>
            <small>
              <a
                className="more"
                href="https://data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070"
              >
                AGMARKNET
              </a>{' '}
              ·{' '}
              {new Date(latest.date).toLocaleDateString('en-IN', {
                dateStyle: 'medium',
                timeZone: 'Asia/Kolkata',
              })}
              {latest.stale ? ' · Stale' : ''}
            </small>
          </div>
          <p>{[...new Set(market.flatMap((r) => r.markets || []))].join(' · ')}</p>
          <table aria-label={latest.district + ' mandi prices'}>
            <thead>
              <tr>
                <th>{w('Crop', 'फसल', 'ਫ਼ਸਲ')}</th>
                <th>{w('Average', 'औसत', 'ਔਸਤ')} / kg</th>
                <th>{w('Range', 'सीमा', 'ਰੇਂਜ')} / kg</th>
              </tr>
            </thead>
            <tbody>
              {market.slice(0, expanded ? market.length : 5).map((r) => (
                <tr key={r.crop}>
                  <td>{r.crop}</td>
                  <td>
                    <b>₹{r.price.toFixed(2)}</b>
                  </td>
                  <td>
                    ₹{r.min}–{r.max}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {market.length > 5 && (
            <button className="chip" aria-expanded={expanded} onClick={() => expand(!expanded)}>
              {expanded
                ? w('Show less', 'कम दिखाएं', 'ਘੱਟ ਦਿਖਾਓ')
                : w('Show all crops', 'सभी फसलें', 'ਸਾਰੀਆਂ ਫ਼ਸਲਾਂ') + ' (' + market.length + ')'}
            </button>
          )}
        </div>
      )}
      {ids && (
        <table>
          <caption>Grower prices compared with each listing’s own district</caption>
          <thead>
            <tr>
              <th>{t.cropHeader}</th>
              <th>{t.mandiPriceHeader}</th>
              <th>{t.kisanPriceHeader}</th>
            </tr>
          </thead>
          <tbody>
            {listings
              .filter((l) => l.districtBenchmarkPrice > 0)
              .slice(0, 5)
              .map((l) => (
                <tr key={l._id}>
                  <td>
                    {l.crop}
                    <small>{l.location.district}</small>
                  </td>
                  <Quote listing={l} prices={prices} />
                  <td>₹{l.pricePerKg}/kg</td>
                </tr>
              ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
