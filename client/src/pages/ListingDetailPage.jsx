import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { BadgeCheck, ArrowLeft, ZoomIn, ShoppingBasket } from 'lucide-react';
import { Dialog, useMarket, useListings } from '../components/Market';
import ListingCard, { imageUrl, Favorite } from '../components/ListingCard';
import { listingsApi, trendsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

const PriceTrendChart = React.lazy(() => import('../components/PriceTrendChart'));

export default function ListingDetailPage() {
  const location = useLocation();
  return <Detail key={location.key} />;
}
function Similar({ listing }) {
  const { listings, loading, error } = useListings({ category: listing.category, limit: 5 });
  const others = listings.filter((l) => l._id !== listing._id).slice(0, 4);
  if (!others.length)
    return (
      <p role="status">
        {loading ? 'Loading…' : error ? 'Could not load similar produce.' : 'No similar listings.'}
      </p>
    );
  return (
    <section>
      <div className="products">
        {others.map((l) => (
          <ListingCard key={l._id} listing={l} />
        ))}
      </div>
    </section>
  );
}
function Detail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { add, ready, busy, cart } = useMarket();
  const [index, select] = useState(0),
    [zoom, enlarge] = useState(false),
    [failed, fail] = useState(false);
  const location = useLocation();
  const qty = Number(new URLSearchParams(location.search).get('qty')) || undefined;

  const [listing, setListing] = useState(null);
  const [history, showHistory] = useState(false);
  const [related, showRelated] = useState(false);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [draft, setOrderQty] = useState(null);
  useEffect(() => {
    const ctl = new AbortController();
    listingsApi
      .getListingById(id, ctl.signal)
      .then(({ data }) => {
        if (!ctl.signal.aborted && data.success) {
          const l = data.listing;
          setListing(l);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!ctl.signal.aborted) setLoading(false);
      });
    return () => ctl.abort();
  }, [id]);
  useEffect(() => {
    if (!history || !listing || report) return;
    let active = true;
    const district = listing.location?.district || listing.farmerId?.location?.district;
    trendsApi
      .getPriceTrends(listing.crop, district, listing.location?.state)
      .then(({ data }) => {
        if (active) setReport(data);
      })
      .catch(() => {
        if (active) setReport({ failed: true });
      });
    return () => {
      active = false;
    };
  }, [history, listing, report]);
  const { trends = [], mandi, coverage, benchmarkPrice = 0 } = report || {};

  if (loading)
    return (
      <div className="shell notice" role="status">
        Loading harvest…
      </div>
    );
  if (!listing)
    return (
      <div className="shell notice">
        Listing unavailable. <Link to="/listings">Browse produce</Link>
      </div>
    );
  const l = listing,
    farmer = l.farmerId;
  const existing = cart.find((row) => row.id === id);
  const orderQty = draft ?? Math.min(qty ?? existing?.qty ?? 1, l.quantityKg);
  const amount =
    Math.round((Math.round(l.pricePerKg * 100) * Math.round(orderQty * 1000)) / 1000) / 100;
  const delivery = l.deliveryFee ?? null;
  const total = (amount + (delivery || 0)).toFixed(2);
  const invalid =
    !/^\d+(\.\d{1,3})?$/.test(String(orderQty)) ||
    orderQty < 1 ||
    orderQty > l.quantityKg ||
    !Number.isFinite(Number(orderQty)) ||
    l.status !== 'available';
  const buyer = !user || ['buyer', 'consumer'].includes(user.role);
  const last = trends.at(-1);
  const picture = imageUrl(l.images?.[index]);
  const orderButton = (
    <button
      className="action"
      disabled={invalid || !buyer}
      onClick={() => navigate('/checkout?buy=' + l._id + '&qty=' + orderQty)}
    >
      {!buyer
        ? 'Buyer account required'
        : l.quantityKg < 1
          ? 'Sold out'
          : user
            ? 'Buy now'
            : 'Sign in to order'}
    </button>
  );
  const cost = (
    <div className="line">
      <div className="row between">
        <span>
          {orderQty || 0} kg × ₹{l.pricePerKg}
        </span>
        <b>₹{amount.toFixed(2)}</b>
      </div>
      <div className="row between">
        <span>Delivery</span>
        <span>{delivery == null ? 'Confirm with grower' : '₹' + delivery}</span>
      </div>
      <div className="row between">
        <b>{delivery == null ? 'Produce subtotal' : 'Total'}</b>
        <strong>₹{total}</strong>
      </div>
    </div>
  );
  return (
    <div className="shell detail">
      <Link className="more" to="/listings">
        <ArrowLeft /> Marketplace
      </Link>
      <div className={'detailGrid' + (picture && !failed ? '' : ' noPhoto')}>
        <div>
          {picture && !failed && (
            <button
              className="gallery"
              aria-label="Zoom produce photo"
              disabled={failed || !picture}
              onClick={() => enlarge(true)}
            >
              <img fetchPriority="high" alt={l.crop} src={picture} onError={() => fail(true)} />
              <ZoomIn />
            </button>
          )}
          {l.images?.length > 1 && (
            <div className="row thumbs wrap">
              {l.images.map((url, i) => (
                <button
                  key={i}
                  aria-pressed={i === index}
                  onClick={() => {
                    select(i);
                    fail(false);
                  }}
                >
                  <img src={imageUrl(url)} alt={'Photo ' + (i + 1)} />
                </button>
              ))}
            </div>
          )}
          {zoom && (
            <Dialog title={l.crop} close={() => enlarge(false)}>
              <img className="zoom" src={picture} alt={l.crop} />
            </Dialog>
          )}
        </div>
        <div className="buy">
          <div className="eyebrow">
            {l.category} · {l.farmingType}
          </div>
          <div className="row between">
            <h1>{l.crop}</h1>
            {buyer && <Favorite listing={l} />}
          </div>
          <p>
            {l.variety} · Harvest date{' '}
            {new Date(l.harvestDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
          </p>
          {farmer && (
            <Link className="more" to={'/listings?farmer=' + farmer._id}>
              {farmer.verified && <BadgeCheck aria-label="Verified" />}
              {farmer.name} · {l.location.district} →
            </Link>
          )}
          {l.growerRating && (
            <p>
              Grower rating · {l.growerRating.average.toFixed(1)}/5 from {l.growerRating.count}{' '}
              verified purchases
            </p>
          )}
          {l.description && <p>{l.description}</p>}
          <div className="row between">
            <strong>₹{l.pricePerKg} / kg</strong>
            {l.quantityKg} kg available
          </div>
          <div className="row between wrap">
            <label htmlFor="weight">Weight (kg)</label>
            <input
              id="weight"
              inputMode="decimal"
              className="field"
              type="number"
              min="1"
              step="0.001"
              max={l.quantityKg}
              value={orderQty}
              onChange={(e) => setOrderQty(e.target.value)}
            />
          </div>
          {invalid && l.quantityKg >= 1 && (
            <p role="alert">Choose 1–{l.quantityKg} kg, up to three decimal places.</p>
          )}
          <p>
            {l.deliveryDays
              ? 'Delivery in about ' + l.deliveryDays + (l.deliveryDays === 1 ? ' day' : ' days')
              : 'Confirm delivery timing with the grower.'}
          </p>
          {!invalid && cost}
          <div className="row purchaseActions">
            {buyer && l.quantityKg >= 1 && (
              <button
                className="chip"
                disabled={invalid || busy || !ready}
                onClick={() =>
                  existing?.qty === Number(orderQty)
                    ? navigate('/basket')
                    : add(l, Number(orderQty))
                }
              >
                <ShoppingBasket size={18} />
                {existing
                  ? existing.qty === Number(orderQty)
                    ? 'View basket'
                    : 'Update basket'
                  : 'Add to basket'}
              </button>
            )}
            {orderButton}
          </div>
        </div>
      </div>
      <details
        className="extraInfo"
        onToggle={(e) => {
          if (e.currentTarget.open) showHistory(true);
        }}
      >
        <summary>Mandi price history</summary>
        {!report ? (
          <p role="status">Loading prices…</p>
        ) : report.failed ? (
          <button className="chip" onClick={() => setReport(null)}>
            Retry prices
          </button>
        ) : last ? (
          <>
            <p>
              {coverage || l.location.district} ·{' '}
              {new Date(last.rawDate).toLocaleDateString('en-IN')} ·{' '}
              {mandi
                ? 'AGMARKNET ₹' + mandi.price + '/kg (' + mandi.observations + ' quotes)'
                : 'Illustrative prices'}
              {mandi?.stale ? ' · Stale report, benchmark estimated.' : ''}
            </p>
            <React.Suspense fallback={<p role="status">Loading price chart…</p>}>
              <PriceTrendChart
                trends={trends}
                benchmarkPrice={benchmarkPrice}
                currentPrice={l.pricePerKg}
                crop={l.crop}
                district={coverage || l.location.district}
                fairPriceFloor={Number((benchmarkPrice * 0.7).toFixed(2))}
              />
            </React.Suspense>
          </>
        ) : (
          <p>No historical prices available.</p>
        )}
      </details>
      {l.reviews?.length > 0 && (
        <details className="extraInfo">
          <summary>Buyer reviews ({l.reviews.length})</summary>
          {l.reviews.map((r) => (
            <article className="line" key={r._id}>
              <b>{r.review.rating}/5 · Verified purchase</b>
              <p>{r.review.comment}</p>
            </article>
          ))}
        </details>
      )}
      <details
        className="extraInfo"
        onToggle={(e) => {
          if (e.currentTarget.open) showRelated(true);
        }}
      >
        <summary>Similar produce</summary>
        {related && <Similar listing={l} />}
      </details>
    </div>
  );
}
