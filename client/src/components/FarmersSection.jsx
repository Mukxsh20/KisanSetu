import React, { useState } from 'react';
import { MapPin, Sprout, ShieldCheck, Heart } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

// Illustrated SVG Avatars in KisanSetu Mandi Palette
const FarmerAvatar = ({ type, name }) => {
  if (type === 'punjab') {
    return (
      <svg viewBox="0 0 120 120" className="w-full h-full bg-[#FAF3E8]">
        {/* Background Field & Sun */}
        <circle cx="60" cy="60" r="55" fill="#EFE2CC" />
        <circle cx="85" cy="35" r="18" fill="#E9A319" opacity="0.4" />
        <path d="M10,110 Q60,85 110,110 L110,120 L10,120 Z" fill="#3E6B2E" opacity="0.3" />
        {/* Body Kurta */}
        <path d="M25,120 Q60,95 95,120 Z" fill="#D9B98A" stroke="#2A1F16" strokeWidth="2.5" />
        {/* Face */}
        <ellipse cx="60" cy="68" rx="20" ry="22" fill="#D49110" opacity="0.25" />
        <ellipse cx="60" cy="67" rx="19" ry="21" fill="#EADDC3" stroke="#2A1F16" strokeWidth="2.5" />
        {/* Beard & Mustache */}
        <path d="M42,66 Q60,92 78,66 Q70,98 50,98 Q42,92 42,66 Z" fill="#2A1F16" />
        <path d="M48,68 Q60,74 72,68" stroke="#2A1F16" strokeWidth="3" strokeLinecap="round" />
        {/* Eyes & Smile */}
        <circle cx="53" cy="60" r="2.5" fill="#2A1F16" />
        <circle cx="67" cy="60" r="2.5" fill="#2A1F16" />
        {/* Saffron Pagri / Turban */}
        <path
          d="M38,54 C35,32 55,20 65,22 C78,24 86,35 84,54 C82,54 75,44 60,45 C45,46 38,54 38,54 Z"
          fill="#E9A319"
          stroke="#2A1F16"
          strokeWidth="2.5"
        />
        <path d="M42,38 Q60,46 80,34" stroke="#2A1F16" strokeWidth="2" fill="none" />
        {/* Wheat sprig on side */}
        <path d="M96,50 Q92,75 88,100" stroke="#E9A319" strokeWidth="2" fill="none" />
      </svg>
    );
  }

  if (type === 'maharashtra') {
    return (
      <svg viewBox="0 0 120 120" className="w-full h-full bg-[#FAF3E8]">
        <circle cx="60" cy="60" r="55" fill="#EFE2CC" />
        <circle cx="35" cy="35" r="16" fill="#C23B22" opacity="0.2" />
        <path d="M10,110 Q60,88 110,110 L110,120 L10,120 Z" fill="#3E6B2E" opacity="0.3" />
        {/* Body Kurta */}
        <path d="M25,120 Q60,95 95,120 Z" fill="#FDFBF7" stroke="#2A1F16" strokeWidth="2.5" />
        {/* Red Gamcha */}
        <path d="M35,98 Q50,115 60,120" stroke="#C23B22" strokeWidth="5" strokeLinecap="round" />
        {/* Face */}
        <ellipse cx="60" cy="67" rx="19" ry="21" fill="#EADDC3" stroke="#2A1F16" strokeWidth="2.5" />
        <path d="M49,70 Q60,76 71,70" stroke="#2A1F16" strokeWidth="3" strokeLinecap="round" />
        <circle cx="53" cy="60" r="2.5" fill="#2A1F16" />
        <circle cx="67" cy="60" r="2.5" fill="#2A1F16" />
        {/* White Gandhi Topi */}
        <path d="M38,48 Q60,30 82,48 Q60,44 38,48 Z" fill="#FDFBF7" stroke="#2A1F16" strokeWidth="2.5" />
      </svg>
    );
  }

  if (type === 'haryana') {
    return (
      <svg viewBox="0 0 120 120" className="w-full h-full bg-[#FAF3E8]">
        <circle cx="60" cy="60" r="55" fill="#EFE2CC" />
        <circle cx="85" cy="35" r="16" fill="#E9A319" opacity="0.3" />
        <path d="M10,110 Q60,88 110,110 L110,120 L10,120 Z" fill="#3E6B2E" opacity="0.3" />
        {/* Body & Dupatta */}
        <path d="M25,120 Q60,95 95,120 Z" fill="#E9A319" opacity="0.8" stroke="#2A1F16" strokeWidth="2.5" />
        {/* Face */}
        <ellipse cx="60" cy="67" rx="18" ry="20" fill="#EADDC3" stroke="#2A1F16" strokeWidth="2.5" />
        {/* Bindi */}
        <circle cx="60" cy="54" r="2" fill="#C23B22" />
        <circle cx="53" cy="62" r="2.5" fill="#2A1F16" />
        <circle cx="67" cy="62" r="2.5" fill="#2A1F16" />
        <path d="M54,74 Q60,78 66,74" stroke="#2A1F16" strokeWidth="2" strokeLinecap="round" fill="none" />
        {/* Yellow Dupatta over head */}
        <path
          d="M36,70 C34,40 50,30 60,30 C70,30 86,40 84,70 C80,50 40,50 36,70 Z"
          fill="#E9A319"
          stroke="#2A1F16"
          strokeWidth="2.5"
        />
      </svg>
    );
  }

  // Kerala
  return (
    <svg viewBox="0 0 120 120" className="w-full h-full bg-[#FAF3E8]">
      <circle cx="60" cy="60" r="55" fill="#EFE2CC" />
      <circle cx="35" cy="35" r="16" fill="#3E6B2E" opacity="0.3" />
      <path d="M10,110 Q60,88 110,110 L110,120 L10,120 Z" fill="#3E6B2E" opacity="0.4" />
      {/* Body Kurta */}
      <path d="M25,120 Q60,95 95,120 Z" fill="#FDFBF7" stroke="#2A1F16" strokeWidth="2.5" />
      {/* Face */}
      <ellipse cx="60" cy="67" rx="19" ry="21" fill="#EADDC3" stroke="#2A1F16" strokeWidth="2.5" />
      {/* Mustache */}
      <path d="M47,70 Q60,76 73,70" stroke="#2A1F16" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="53" cy="60" r="2.5" fill="#2A1F16" />
      <circle cx="67" cy="60" r="2.5" fill="#2A1F16" />
      {/* Hair */}
      <path d="M38,55 C38,36 55,30 60,30 C65,30 82,36 82,55 Q60,42 38,55 Z" fill="#2A1F16" />
      {/* Chandan Tilak */}
      <line x1="56" y1="52" x2="64" y2="52" stroke="#FDFBF7" strokeWidth="2" />
    </svg>
  );
};

const farmers = [
  {
    slug: 'gurmeet-singh',
    name: 'Gurmeet Singh',
    avatarType: 'punjab',
    location: 'Phagwara, Kapurthala (Punjab)',
    crops: ['Sharbati Wheat', 'Yellow Mustard', 'Green Peas'],
    yearsFarming: 24,
    acres: 14,
    quote: 'Selling through KisanSetu ensures honest rate realizations on my wheat harvest without losing money to intermediate broker cuts.',
    farmingType: 'Organic Certified',
  },
  {
    slug: 'ramesh-patel',
    name: 'Ramesh Patel',
    avatarType: 'maharashtra',
    location: 'Saswad, Pune (Maharashtra)',
    crops: ['Hybrid Tomato', 'Red Onion', 'Capsicum'],
    yearsFarming: 18,
    acres: 8.5,
    quote: 'Our tomatoes used to suffer during transport delays. Now bulk buyers receive fresh morning harvests directly on the same day.',
    farmingType: 'Natural Farming',
  },
  {
    slug: 'sarla-devi',
    name: 'Sarla Devi',
    avatarType: 'haryana',
    location: 'Nilokheri, Karnal (Haryana)',
    crops: ['Basmati 1121 Rice', 'Moong Dal', 'Wheat'],
    yearsFarming: 15,
    acres: 6,
    quote: 'Direct bank payments upon weighment verification give our family financial certainty without months of waiting.',
    farmingType: 'Organic Certified',
  },
  {
    slug: 'anandhan-nair',
    name: 'Anandhan Nair',
    avatarType: 'kerala',
    location: 'Sultan Bathery, Wayanad (Kerala)',
    crops: ['Green Cardamom', 'Malabar Black Pepper', 'Ginger'],
    yearsFarming: 28,
    acres: 10,
    quote: 'Buyers across India now purchase our high-grade hill spices straight from the plantation with full transparency.',
    farmingType: 'Natural Spices',
  },
];

export default function FarmersSection() {
  const { t } = useLanguage();
  const [imageErrors, setImageErrors] = useState({});

  return (
    <section id="farmers" className="space-y-8 scroll-mt-28">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 pb-2 border-b-2 border-[#2A1F16]/20">
        <div>
          <div className="flex items-center gap-2">
            <span className="stamp-paddy font-bold">
              Farmers on KisanSetu
            </span>
            <span className="text-xs font-bold text-[#7A6652] bg-[#EFE2CC] px-2 py-0.5 rounded border border-[#2A1F16]/30">
              Sample profiles for demo
            </span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-[#2A1F16] mt-1">
            {t.meetFarmersTitle || 'Meet Verified Mandi Growers'}
          </h2>
          <p className="text-base text-[#4E3C2D] mt-2 max-w-2xl">
            {t.meetFarmersSubtitle || 'Direct connection to multigenerational farming families who harvest with care.'}
          </p>
        </div>
      </div>

      {/* 4 Farmer Stories Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {farmers.map((farmer) => {
          const hasImageError = imageErrors[farmer.slug];
          
          return (
            <div
              key={farmer.name}
              className="bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md p-5 shadow-hard flex flex-col justify-between hover:shadow-hard-xl hover:-translate-y-1 transition-all"
            >
              <div>
                {/* Farmer Illustrated Avatar / Photo Container */}
                <div className="relative aspect-square w-full rounded-md overflow-hidden border-2 border-[#2A1F16] bg-[#FAF3E8] mb-3 shadow-inner">
                  {/* Real Photo Slot with SVG Illustration Fallback */}
                  {!hasImageError ? (
                    <img
                      src={`/farmers/${farmer.slug}.jpg`}
                      alt={farmer.name}
                      loading="lazy"
                      onError={() =>
                        setImageErrors((prev) => ({ ...prev, [farmer.slug]: true }))
                      }
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FarmerAvatar type={farmer.avatarType} name={farmer.name} />
                  )}
                </div>

                {/* Certification Stamp Badge - Below Avatar */}
                <div className="mb-3">
                  <span className="stamp-paddy text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 inline mr-1" />
                    {farmer.farmingType}
                  </span>
                </div>

                {/* Farmer Name & Village */}
                <h3 className="font-display font-bold text-xl text-[#2A1F16] leading-tight">
                  {farmer.name}
                </h3>
                <p className="text-sm font-semibold text-[#7A6652] flex items-center gap-1.5 mt-1">
                  <MapPin className="w-4 h-4 text-[#C23B22] shrink-0" />
                  <span className="truncate">{farmer.location}</span>
                </p>

                {/* Crops Grown */}
                <div className="mt-3 pt-3 border-t border-[#2A1F16]/20">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#7A6652] mb-1.5">
                    Primary Crops
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {farmer.crops.map((crop) => (
                      <span
                        key={crop}
                        className="px-2 py-0.5 rounded bg-[#FAF3E8] border border-[#2A1F16]/40 text-xs font-bold text-[#2A1F16]"
                      >
                        🌾 {crop}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Qualitative Honest Quote */}
                <div className="mt-4 p-3 bg-[#FAF3E8] border-l-4 border-[#E9A319] rounded-r text-sm text-[#2A1F16] italic leading-relaxed">
                  "{farmer.quote}"
                </div>
              </div>

              {/* Card Footer: Experience & Land */}
              <div className="mt-4 pt-3 border-t-2 border-[#2A1F16]/20 flex items-center justify-between text-sm font-bold text-[#4E3C2D]">
                <span>{farmer.yearsFarming} Yrs Farming</span>
                <span>{farmer.acres} Acres</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
