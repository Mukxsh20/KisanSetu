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
import { useWords } from './Market';
export default function RateBoard({ listings }) {
  const [prices, setPrices] = useState(null);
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
      <p>
        {w(
          'AGMARKNET district averages use reported modal prices per kg. Dates show the trading day. Rates older than seven days are marked stale. Estimates use stored or default prices.',
          'AGMARKNET से जिले के औसत भाव प्रति किलो। अन्य भाव अनुमानित हैं।',
          'AGMARKNET ਦੇ ਜ਼ਿਲ੍ਹਾ ਔਸਤ ਭਾਅ ਪ੍ਰਤੀ ਕਿਲੋ। ਹੋਰ ਭਾਅ ਅਨੁਮਾਨ ਹਨ।',
        )}
      </p>
      <table>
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
      {!listings.some((l) => l.districtBenchmarkPrice > 0) && (
        <p>No benchmarks available for these listings.</p>
      )}
    </section>
  );
}
