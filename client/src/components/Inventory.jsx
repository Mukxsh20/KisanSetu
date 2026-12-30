import React, { useState, useEffect } from 'react';
import { Dialog, categories, useWords } from './Market';
import { deskApi, listingsApi, trendsApi } from '../api/client';
import { Export, day, money, problem, csvFile } from './Dashboard';
import { Crop, imageUrl } from './ListingCard';
import { Pencil, Pause, Play, Trash2 } from 'lucide-react';
const dateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
const today = () => new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const scheduled = (d) => (d ? new Date(+new Date(d) + 19800000).toISOString().slice(0, 16) : '');
const stamp = (d) => (d ? new Date(d + '+05:30').toISOString() : null);
const types = ['Organic', 'Natural', 'Conventional', 'Hydroponic'];
const columns = [
  'crop',
  'variety',
  'category',
  'quantityKg',
  'pricePerKg',
  'harvestDate',
  'farmingType',
  'lowStockKg',
  'availableFrom',
  'deliveryFee',
  'deliveryDays',
  'description',
];
export function stockState(l) {
  if (l.hidden) return 'Hidden';
  if (l.paused) return 'Paused';
  if (new Date(l.availableFrom) > new Date()) return 'Scheduled';
  if (l.quantityKg < 1) return 'Sold out';
  return l.quantityKg <= (l.lowStockKg ?? 10) ? 'Low stock' : 'Available';
}

function Import({ close, finish }) {
  const [rows, set] = useState([]),
    [error, warn] = useState(''),
    [busy, wait] = useState(false);
  async function read(file) {
    set([]);
    warn('');
    if (!file) return;
    wait(true);
    try {
      if (file.size > 60000) throw Error('Use a CSV smaller than 60 KB.');
      const { default: Papa } = await import('papaparse');
      const parsed = Papa.parse(await file.text(), {
        header: true,
        skipEmptyLines: 'greedy',
        transformHeader: (h) => h.trim(),
      });
      if (
        parsed.errors.length ||
        parsed.meta.fields.some((h) => !columns.includes(h)) ||
        Object.keys(parsed.meta.renamedHeaders || {}).length
      )
        throw Error('Check the column names and row lengths against the template.');
      if (!parsed.data.length || parsed.data.length > 50) throw Error('Choose 1–50 rows.');
      const items = parsed.data.map((r, i) => {
        const x = Object.fromEntries(
          Object.entries(r)
            .filter(([, value]) => value.trim())
            .map(([k, v]) => [k, v.trim()]),
        );
        const fail = (field) => {
          throw Error('Row ' + (i + 2) + ' · Check ' + field + '. No rows imported.');
        };
        if (!x.crop || x.crop.length < 2) fail('crop');
        if (
          !x.harvestDate ||
          !/^\d{4}-\d\d-\d\d$/.test(x.harvestDate) ||
          isNaN(Date.parse(x.harvestDate)) ||
          dateInput(x.harvestDate) !== x.harvestDate
        )
          fail('harvestDate');
        if (x.availableFrom) {
          if (
            !/^\d{4}-\d\d-\d\d$/.test(x.availableFrom) ||
            isNaN(Date.parse(x.availableFrom)) ||
            dateInput(x.availableFrom) !== x.availableFrom
          )
            fail('availableFrom');
          x.availableFrom = stamp(x.availableFrom + 'T00:00');
        }
        if (!categories.includes(x.category)) fail('category');
        if (x.farmingType && !types.includes(x.farmingType)) fail('farmingType');
        for (const [key, min, max, decimals] of [
          ['quantityKg', 1, 1e7, 3],
          ['pricePerKg', 1, 1e6, 2],
          ['lowStockKg', 0, 1e7, 3],
          ['deliveryFee', 0, 100000, 2],
          ['deliveryDays', 1, 90, 0],
        ]) {
          if (!x[key] && !['pricePerKg', 'quantityKg'].includes(key)) continue;
          if (
            !/^\d+(\.\d+)?$/.test(x[key]) ||
            x[key] < min ||
            x[key] > max ||
            (x[key].split('.')[1]?.length || 0) > decimals
          )
            fail(key);
          x[key] = Number(x[key]);
        }
        return x;
      });
      if (new Blob([JSON.stringify({ rows: items })]).size > 64000)
        throw Error('Split the file into smaller batches.');
      set(items);
    } catch (e) {
      warn(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog
      title="Import produce"
      close={() => {
        if (!busy) close();
      }}
    >
      <p>
        Upload up to 50 new listings for your farm. Use YYYY-MM-DD dates. Scheduled listings open at
        midnight in India. Leave availableFrom blank to publish immediately.
      </p>
      <button
        className="chip"
        onClick={() =>
          csvFile(
            'produce-template',
            columns.join(',') +
              '\r\nTomato,Hybrid,Vegetables,100,32,' +
              today() +
              ',Conventional,10,,25,2,',
          )
        }
      >
        Download CSV template
      </button>
      <label>
        CSV file
        <input
          type="file"
          className="field"
          disabled={busy}
          accept=".csv,text/csv"
          onChange={(e) => read(e.target.files[0])}
        />
      </label>
      {rows.length > 0 && (
        <>
          <div className="deskScroll" role="region" aria-label="CSV preview" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Crop</th>
                  <th>kg</th>
                  <th>₹/kg</th>
                  <th>Publish</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i}>
                    <td>{r.crop}</td>
                    <td>{r.quantityKg}</td>
                    <td>{r.pricePerKg}</td>
                    <td>{r.availableFrom ? day(r.availableFrom) : 'Now'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button
            disabled={busy}
            className="action"
            onClick={async () => {
              wait(true);
              try {
                await deskApi.bulk(rows);
                finish(
                  rows.length + (rows.length === 1 ? ' listing imported.' : ' listings imported.'),
                );
              } catch (e) {
                warn(problem(e));
              } finally {
                wait(false);
              }
            }}
          >
            Import {rows.length} {rows.length === 1 ? 'listing' : 'listings'}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </Dialog>
  );
}

function Editor({ item, close, finish, user }) {
  const w = useWords();
  const [busy, wait] = useState(false),
    [error, warn] = useState('');
  const [crop, setCrop] = useState(item?.crop || ''),
    [price, setPrice] = useState(item?.pricePerKg || ''),
    [benchmark, set] = useState(null);
  useEffect(() => {
    let current = true;
    set(null);
    const timer = setTimeout(() => {
      if (crop.trim().length >= 2)
        trendsApi
          .getPriceTrends(
            crop,
            item?.location?.district || user.location?.district,
            item?.location?.state || user.location?.state,
          )
          .then((r) => {
            if (current) set(r.data.benchmarkPrice);
          })
          .catch(() => {});
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [crop]);
  async function save(e) {
    e.preventDefault();
    warn('');
    wait(true);
    const data = new FormData(e.currentTarget);
    const values = Object.fromEntries(data);
    delete values.images;
    try {
      values.availableFrom = stamp(values.availableFrom);
      if (item) {
        values.revision = item.__v;
        for (const key of ['deliveryFee', 'deliveryDays'])
          if (values[key] === '') values[key] = null;
        await deskApi.edit(item._id, values);
      } else {
        const files = data.getAll('images').filter((x) => x.size);
        if (files.length > 5 || files.some((x) => x.size > 5 * 1024 * 1024))
          throw Error('Use up to five images, at most 5 MB each.');
        const payload = new FormData();
        for (const [key, value] of Object.entries(values))
          if (value !== null && value !== '') payload.append(key, value);
        files.forEach((file) => payload.append('images', file));
        await listingsApi.createListing(payload);
      }
      finish(item ? 'Listing updated.' : 'Listing saved.');
    } catch (e) {
      warn(problem(e));
    } finally {
      wait(false);
    }
  }
  return (
    <Dialog
      title={
        item
          ? w('Edit listing', 'सूची बदलें', 'ਸੂਚੀ ਬਦਲੋ')
          : w('List farm produce', 'फसल जोड़ें', 'ਫ਼ਸਲ ਸ਼ਾਮਲ ਕਰੋ')
      }
      close={() => {
        if (!busy) close();
      }}
    >
      <form className="editor" onSubmit={save}>
        <label>
          {w('Crop', 'फसल', 'ਫ਼ਸਲ')}
          <input
            id="crop"
            className="field"
            name="crop"
            minLength={2}
            maxLength={100}
            required
            value={crop}
            onChange={(e) => setCrop(e.target.value)}
          />
        </label>
        <label>
          {w('Variety', 'किस्म', 'ਕਿਸਮ')}
          <input
            className="field"
            name="variety"
            defaultValue={item?.variety || 'Standard'}
            required
          />
        </label>
        <label>
          {w('Category', 'श्रेणी', 'ਸ਼੍ਰੇਣੀ')}
          <select className="field" name="category" defaultValue={item?.category}>
            {categories.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          {w('Farming method', 'खेती का तरीका', 'ਖੇਤੀ ਦਾ ਤਰੀਕਾ')}
          <select
            className="field"
            name="farmingType"
            defaultValue={item?.farmingType || user.farmerDetails?.farmingType || 'Conventional'}
          >
            {types.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          {w('Available kg', 'उपलब्ध किलो', 'ਉਪਲਬਧ ਕਿਲੋ')}
          <input
            id="quantity"
            name="quantityKg"
            className="field"
            type="number"
            min={item ? 0 : 1}
            max={1e7}
            step=".001"
            required
            defaultValue={item?.quantityKg}
          />
        </label>
        <label>
          {w('Price per kg (₹)', 'भाव (₹/किलो)', 'ਭਾਅ (₹/ਕਿਲੋ)')}
          <input
            id="price"
            className="field"
            name="pricePerKg"
            type="number"
            required
            min="1"
            max={1e6}
            step=".01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        {benchmark > 0 && (
          <p className="wide">
            Indicative benchmark {money(benchmark)}/kg.{' '}
            {price && price < benchmark * 0.7
              ? 'Price below 70% of the benchmark. Check before publishing.'
              : ''}
          </p>
        )}
        <label>
          {w('Low stock alert (kg)', 'कम स्टॉक (किलो)', 'ਘੱਟ ਸਟਾਕ (ਕਿਲੋ)')}
          <input
            className="field"
            type="number"
            min="0"
            step=".001"
            required
            name="lowStockKg"
            defaultValue={item?.lowStockKg ?? 10}
          />
        </label>
        <label>
          {w('Harvest date', 'कटाई की तारीख', 'ਵਾਢੀ ਦੀ ਮਿਤੀ')}
          <input
            className="field"
            type="date"
            required
            name="harvestDate"
            defaultValue={dateInput(item?.harvestDate) || today()}
          />
        </label>
        <label className="wide">
          {w('Publish from (IST) · blank for now', 'प्रकाशन समय (IST)', 'ਪ੍ਰਕਾਸ਼ਨ ਸਮਾਂ (IST)')}
          <input
            className="field"
            type="datetime-local"
            name="availableFrom"
            defaultValue={scheduled(item?.availableFrom)}
          />
        </label>
        <label>
          {w('Delivery fee (₹ per order)', 'डिलीवरी शुल्क (₹)', 'ਡਿਲੀਵਰੀ ਫੀਸ (₹)')}
          <input
            className="field"
            name="deliveryFee"
            type="number"
            step=".01"
            min="0"
            max="100000"
            placeholder="By agreement"
            defaultValue={item?.deliveryFee}
          />
        </label>
        <label>
          {w('Delivery time (days)', 'डिलीवरी के दिन', 'ਡਿਲੀਵਰੀ ਦੇ ਦਿਨ')}
          <input
            className="field"
            name="deliveryDays"
            type="number"
            min="1"
            max="90"
            defaultValue={item?.deliveryDays}
          />
        </label>
        {!item && (
          <label className="wide">
            Photos · up to five JPEG, PNG or WebP files
            <input
              className="field"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              name="images"
            />
          </label>
        )}
        <label className="wide">
          {w('Description', 'विवरण', 'ਵੇਰਵਾ')}
          <textarea className="field" name="description" defaultValue={item?.description} />
        </label>
        {error && (
          <p className="wide" role="alert">
            {error}
          </p>
        )}
        <button className="action wide" type="submit" disabled={busy}>
          {item
            ? w('Save changes', 'बदलाव सहेजें', 'ਬਦਲਾਅ ਸੁਰੱਖਿਅਤ ਕਰੋ')
            : w('Publish listing', 'प्रकाशित करें', 'ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ')}
        </button>
      </form>
    </Dialog>
  );
}
export function Inventory({ rows, user, modal, setModal, finish, filter, setFilter }) {
  const w = useWords();
  const [q, search] = useState(''),
    [error, warn] = useState(''),
    [busy, wait] = useState(false);
  const list = rows.filter(
    (l) =>
      (!filter || stockState(l) === filter) &&
      [l.crop, l.variety, l.category].join(' ').toLowerCase().includes(q.trim().toLowerCase()),
  );
  async function change(l, archive = false) {
    wait(true);
    warn('');
    try {
      if (archive) await listingsApi.deleteListing(l._id);
      else await deskApi.edit(l._id, { paused: !l.paused, revision: l.__v });
      finish(archive ? 'Listing archived.' : l.paused ? 'Listing resumed.' : 'Listing paused.');
    } catch (e) {
      warn(problem(e));
    } finally {
      wait(false);
    }
  }
  return (
    <div className="deskStack">
      <div className="row between wrap deskFilters">
        <div className="row wrap">
          <input
            className="field"
            aria-label="Search inventory"
            type="search"
            placeholder={w('Search inventory', 'फसल खोजें', 'ਫ਼ਸਲ ਲੱਭੋ')}
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          <select
            className="field"
            aria-label="Inventory status"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">{w('All listings', 'सभी फसलें', 'ਸਾਰੀਆਂ ਫ਼ਸਲਾਂ')}</option>
            {['Available', 'Low stock', 'Sold out', 'Scheduled', 'Paused', 'Hidden'].map((x) => (
              <option key={x} value={x}>
                {x} ({rows.filter((l) => stockState(l) === x).length})
              </option>
            ))}
          </select>
        </div>
        <Export
          name="inventory"
          count={list.length}
          rows={() =>
            list.map((l) => ({
              ID: l._id,
              Crop: l.crop,
              Variety: l.variety,
              Kg: l.quantityKg,
              'INR per kg': l.pricePerKg,
              Status: stockState(l),
              Harvest: dateInput(l.harvestDate),
              'Publish IST': scheduled(l.availableFrom),
              Threshold: l.lowStockKg ?? 10,
            }))
          }
        />
      </div>
      {error && <p role="alert">{error}</p>}
      {!list.length && (
        <div className="notice">
          {w('No matching listings.', 'कोई सूची नहीं मिली।', 'ਕੋਈ ਸੂਚੀ ਨਹੀਂ ਮਿਲੀ।')}
        </div>
      )}
      {list.map((l) => (
        <article className="panel deskRow" key={l._id}>
          <div className="row stock">
            <div className="photo">
              {l.images?.length ? (
                <img loading="lazy" alt="" src={imageUrl(l.images[0])} />
              ) : (
                <Crop category={l.category} />
              )}
            </div>
            <div>
              <div className="row wrap">
                <h3>{l.crop}</h3>
                <span
                  className={
                    'tag ' +
                    (['Hidden', 'Low stock', 'Sold out'].includes(stockState(l)) ? 'danger' : '')
                  }
                >
                  {stockState(l)}
                </span>
              </div>
              <p>
                {l.variety} · {money(l.pricePerKg)}/kg · {l.quantityKg} kg
              </p>
              <small>
                {l.availableFrom && new Date(l.availableFrom) > new Date()
                  ? 'Opens ' + scheduled(l.availableFrom).replace('T', ' ') + ' IST'
                  : 'Harvest ' + day(l.harvestDate)}{' '}
                · {l.orderStats.totalOrders} orders
              </small>
              {l.hidden && <p>{l.moderationNote}</p>}
              {l.flagged && (
                <p className="changed">
                  Price flagged · {money(l.districtBenchmarkPrice)}/kg benchmark
                </p>
              )}
            </div>
          </div>
          <div className="row wrap">
            <button className="chip" onClick={() => setModal({ item: l })}>
              <Pencil size={15} />
              {w('Edit', 'संपादित करें', 'ਸੋਧੋ')}
            </button>
            <button className="chip" disabled={busy} onClick={() => change(l)}>
              {l.paused ? <Play size={15} /> : <Pause size={15} />}{' '}
              {l.paused ? w('Resume', 'फिर शुरू करें', 'ਮੁੜ ਸ਼ੁਰੂ') : w('Pause', 'रोकें', 'ਰੋਕੋ')}
            </button>
            <button
              className="icon"
              aria-label={'Archive ' + l.crop}
              onClick={() => setModal({ archive: l })}
            >
              <Trash2 />
            </button>
          </div>
        </article>
      ))}
      {modal?.archive ? (
        <Dialog title="Archive listing?" close={() => setModal(null)}>
          <p>{modal.archive.crop} will no longer be available. Existing orders stay on record.</p>
          <button className="action" disabled={busy} onClick={() => change(modal.archive, true)}>
            Archive listing
          </button>
          {error && <p role="alert">{error}</p>}
        </Dialog>
      ) : modal?.bulk ? (
        <Import close={() => setModal(null)} finish={finish} />
      ) : (
        modal && (
          <Editor item={modal.item} user={user} close={() => setModal(null)} finish={finish} />
        )
      )}
    </div>
  );
}
