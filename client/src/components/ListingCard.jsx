import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, ArrowUpRight, MapPin } from 'lucide-react';
import { Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { categories, useMarket } from './Market';
export const imageUrl = (url) =>
  url?.startsWith('/uploads/') ? (import.meta.env.VITE_API_URL || '') + url : url;
export function Crop({ category }) {
  const i = categories.indexOf(category);
  return i < 0 || i > 5 ? (
    <img alt="" src="/harvest-640.webp" />
  ) : (
    <span
      aria-hidden
      className={'crop crop' + i}
      style={{ backgroundPosition: (i % 3) * 50 + '% ' + (i > 2 ? 100 : 0) + '%' }}
    />
  );
}
export function Favorite({ listing, label = false }) {
  const { saved, favorite, ready, busy } = useMarket();
  const { user, isBuyer } = useAuth();
  if (user && !isBuyer) return null;
  const active = saved.some((x) => x.id === listing._id);
  return (
    <button
      className={label ? 'chip' : 'icon heart'}
      aria-label={label ? undefined : 'Wishlist ' + listing.crop}
      aria-pressed={active}
      disabled={!ready || busy}
      onClick={() => favorite(listing)}
    >
      <Heart size={19} fill={active ? 'currentColor' : 'none'} />
      {label && (active ? 'Saved to wishlist' : 'Save to wishlist')}
    </button>
  );
}
import { Delivery } from './RoadComparison';
export default function ListingCard({ listing: l, comparison }) {
  const farmer = l.farmerId;
  const [failed, set] = React.useState(false);
  return (
    <div className="productWrap">
      <Favorite listing={l} />
      <Link className="product" to={'/listings/' + l._id}>
        <div className="photo">
          {!failed && l.images?.length ? (
            <img loading="lazy" alt="" src={imageUrl(l.images[0])} onError={() => set(true)} />
          ) : (
            <Crop category={l.category} />
          )}
          {l.quantityKg <= 10 ? (
            <span>Only {l.quantityKg} kg left</span>
          ) : (
            l.farmingType === 'Organic' && <span>Organic</span>
          )}
        </div>
        <div>
          <div className="row between">
            <h3>{l.crop}</h3>
            <ArrowUpRight size={18} />
          </div>
          <small>
            {l.variety} · {l.quantityKg} kg
          </small>
          <div className="row">
            {farmer?.name}
            {farmer?.verified && <BadgeCheck aria-label="Verified farmer" size={17} />}
          </div>
          <small className="row">
            <MapPin size={14} />
            {l.location?.district}
            {!comparison && l.distanceKm != null && ' · ' + l.distanceKm + ' km straight line'}
          </small>
          <Delivery listing={l} comparison={comparison} />
          <div className="line">
            <b>₹{l.pricePerKg}</b> / kg
          </div>
        </div>
      </Link>
    </div>
  );
}
