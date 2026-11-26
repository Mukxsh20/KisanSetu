import React from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Calendar,
  Phone,
  MessageCircle,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

function ListingCard({ listing, index = 0 }) {
  const { t } = useLanguage();

  const {
    _id,
    crop,
    variety,
    category,
    quantityKg,
    pricePerKg,
    harvestDate,
    images,
    farmingType,
    location,
    farmerId,
    distanceKm,
  } = listing;

  const farmerName = farmerId?.name || 'Gurmeet Singh';
  const farmerPhone = farmerId?.phone || '9876543210';
  const isFarmerVerified = farmerId?.verified ?? true;

  const imageSrc =
    images && images.length > 0
      ? images[0].startsWith('http')
        ? images[0]
        : images[0]
      : 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=600&auto=format&fit=crop&q=80';

  // Calculate days since harvest
  const daysAgo = Math.max(
    0,
    Math.floor((Date.now() - new Date(harvestDate).getTime()) / (1000 * 60 * 60 * 24))
  );

  // Mandi price estimate for comparison (struck through)
  const mandiEstimate = Math.round(pricePerKg * 1.35);

  // Alternate -1 to 1 degree tilt that straightens on hover
  const tiltClass =
    index % 3 === 0
      ? '-rotate-[1deg]'
      : index % 3 === 1
      ? 'rotate-[1deg]'
      : '-rotate-[0.5deg]';

  return (
    <div
      className={`group relative bg-[#D9B98A] border-2 border-[#2A1F16] rounded-md shadow-hard hover:shadow-hard-xl hover:rotate-0 hover:-translate-y-1 transition-all duration-200 h-full flex flex-col justify-between p-4 ${tiltClass}`}
    >
      {/* 1. Sack Tag Punched Hole and String SVG at Top */}
      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-10">
        {/* Hanging Jute String SVG */}
        <svg width="18" height="14" viewBox="0 0 18 14" fill="none" className="text-[#2A1F16]">
          <path
            d="M9 0 C9 4, 3 8, 3 13 M9 0 C9 4, 15 8, 15 13"
            stroke="#2A1F16"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        {/* Punched Metal Eyelet */}
        <div className="w-4 h-4 rounded-full bg-[#2A1F16] border border-[#D9B98A] shadow-inner flex items-center justify-center -mt-1">
          <div className="w-1.5 h-1.5 rounded-full bg-[#F6EEDC]" />
        </div>
      </div>

      <div>
        {/* 2. Photo (4:3 aspect ratio, object-cover) */}
        <div className="relative aspect-[4/3] w-full rounded-sm overflow-hidden border-2 border-[#2A1F16] bg-[#EFE2CC] mt-2 mb-3">
          <img
            src={imageSrc}
            alt={`${crop} - ${variety}`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              e.target.src =
                'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=600&auto=format&fit=crop&q=80';
            }}
          />

          {/* Quantity Stock Tag */}
          <div className="absolute bottom-2 right-2 bg-[#FDFBF7] border border-[#2A1F16] px-2 py-0.5 rounded text-xs font-bold text-[#2A1F16] shadow-sm">
            {quantityKg} kg left
          </div>

          {/* Distance Tag if Proximity Search */}
          {distanceKm !== undefined && (
            <div className="absolute bottom-2 left-2 bg-[#FDFBF7] border border-[#2A1F16] px-2 py-0.5 rounded text-xs font-bold text-[#2A1F16] flex items-center gap-1 shadow-sm">
              <MapPin className="w-3 h-3 text-[#C23B22]" />
              <span>{distanceKm} km</span>
            </div>
          )}
        </div>

        {/* 3. Crop Name (Fraunces 22px) & Stamp Badge (Not covering photo) */}
        <div className="mb-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display font-black text-[22px] text-[#2A1F16] leading-tight group-hover:text-[#B87B08] transition-colors">
              {crop}
            </h3>
            
            {/* Rubber Stamp Badge */}
            {farmingType === 'Organic' || !farmingType ? (
              <span className="stamp-paddy text-xs shrink-0 rotate-1">
                {t.organic || 'Organic'}
              </span>
            ) : isFarmerVerified ? (
              <span className="stamp-paddy text-xs shrink-0 -rotate-1">
                <ShieldCheck className="w-3.5 h-3.5 inline mr-0.5" />
                Verified
              </span>
            ) : (
              <span className="stamp-soil text-xs shrink-0">
                {farmingType}
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-[#4E3C2D] mt-0.5">
            {variety || 'Desi Grade A'} • <span className="uppercase text-xs font-bold text-[#7A6652]">{category}</span>
          </p>
        </div>

        {/* 4. Farmer Name + Village (14px) */}
        <div className="flex items-center gap-1.5 text-sm text-[#2A1F16] font-medium mb-2 pb-2 border-b border-[#2A1F16]/20">
          <MapPin className="w-4 h-4 text-[#C23B22] shrink-0" />
          <span className="truncate">
            <strong className="font-bold">{farmerName}</strong>,{' '}
            {location?.village ? `${location.village}, ` : ''}
            {location?.district || 'Pune'}
          </span>
        </div>

        {/* 5. Freshness Line */}
        <div className="flex items-center justify-between text-sm text-[#2A1F16] font-medium mb-3">
          <div className="flex items-center gap-1.5 text-[#3E6B2E] font-bold">
            <Calendar className="w-4 h-4" />
            <span>
              {t.harvested || 'Harvested'}: {daysAgo === 0 ? (t.today || 'Today') : `${daysAgo} ${t.daysAgo || 'days ago'}`}
            </span>
          </div>
        </div>

        {/* 6. Price (28px) with Mandi Price Struck Through */}
        <div className="bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md p-3 mb-4 flex items-center justify-between shadow-hard-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#7A6652]">
              Direct Price
            </p>
            <div className="flex items-baseline gap-1">
              <span className="font-mono font-black text-[28px] text-[#2A1F16] leading-none tabular-nums">
                ₹{pricePerKg}
              </span>
              <span className="text-sm font-bold text-[#7A6652]">/ kg</span>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7A6652]">
              {t.mandiPriceWas || 'Mandi Rate'}
            </p>
            <span className="font-mono text-sm font-bold text-[#C23B22] line-through tabular-nums">
              ₹{mandiEstimate}/kg
            </span>
          </div>
        </div>
      </div>

      {/* 7. Action Buttons (Full-width Buy Now + 44px+ Call & WhatsApp) */}
      <div className="space-y-2 pt-1">
        {/* Full-width Buy Now Button */}
        <Link
          to={`/listings/${_id}`}
          className="btn-mandi-primary w-full min-h-[44px] h-11 text-base font-bold flex items-center justify-center gap-2"
        >
          <span>{t.buyNow || 'Buy Now'}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>

        {/* Call and WhatsApp Icon Buttons (44px+ hit areas) */}
        <div className="grid grid-cols-2 gap-2">
          <a
            href={`tel:${farmerPhone}`}
            className="min-h-[44px] h-11 px-3 bg-[#FDFBF7] hover:bg-[#EFE2CC] text-[#2A1F16] font-bold text-sm rounded border-2 border-[#2A1F16] shadow-hard-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            title={t.callFarmer || 'Call Farmer'}
          >
            <Phone className="w-4 h-4 text-[#2A1F16]" />
            <span>Call</span>
          </a>

          <a
            href={`https://wa.me/91${farmerPhone}?text=Hello%20${encodeURIComponent(farmerName)},%20I%20am%20interested%20in%20your%20${encodeURIComponent(crop)}%20on%20KisanSetu.`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] h-11 px-3 bg-[#E9F2E4] hover:bg-[#3E6B2E] hover:text-[#FDFBF7] text-[#3E6B2E] font-bold text-sm rounded border-2 border-[#2A1F16] shadow-hard-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            title={t.whatsapp || 'WhatsApp'}
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export default React.memo(ListingCard);
