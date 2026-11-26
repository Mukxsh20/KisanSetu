import React, { useState, useEffect, useRef } from 'react';
import { TrendingUp, RefreshCw, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const rateData = [
  { crop: 'Tomato (Hybrid)', mandi: 24, kisan: 36, gain: 12, unit: 'kg' },
  { crop: 'Sharbati Wheat', mandi: 28, kisan: 42, gain: 14, unit: 'kg' },
  { crop: 'Red Onion (Nashik)', mandi: 18, kisan: 28, gain: 10, unit: 'kg' },
  { crop: 'Basmati Rice 1121', mandi: 65, kisan: 88, gain: 23, unit: 'kg' },
  { crop: 'Organic Potato', mandi: 16, kisan: 25, gain: 9, unit: 'kg' },
];

export default function RateBoard() {
  const { t } = useLanguage();
  const [boardTime, setBoardTime] = useState('');
  const [hasAnimated, setHasAnimated] = useState(false);
  const boardRef = useRef(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setBoardTime(
        now.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      );
    };
    updateTime();

    // Check prefers-reduced-motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) {
      setHasAnimated(true);
      return;
    }

    // IntersectionObserver to animate once on scroll into view
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setHasAnimated(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (boardRef.current) {
      observer.observe(boardRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={boardRef}
      id="rates"
      className="w-full bg-[#2A1F16] border-4 border-[#D9B98A] rounded-md p-6 sm:p-7 shadow-hard-xl text-[#FDFBF7] relative overflow-hidden"
    >
      {/* Chalkboard Texture Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b-2 border-[#D9B98A]/40 mb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 rounded-full bg-[#E9A319] animate-pulse" />
            <h3 className="font-display font-black text-2xl sm:text-3xl text-[#E9A319] tracking-wide">
              {t.rateBoardTitle || "Today's Mandi Rate Board"}
            </h3>
          </div>
          <p className="text-sm text-[#EFE2CC] font-medium mt-1">
            {t.rateBoardSub || "Sample rates for demo"} • {boardTime}
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto px-3 py-1.5 bg-[#1F1710] border-2 border-[#D9B98A]/60 rounded text-sm text-[#EFE2CC] font-bold">
          <RefreshCw className="w-4 h-4 text-[#E9A319]" />
          <span>Live APMC Sync</span>
        </div>
      </div>

      {/* Board Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b-2 border-[#D9B98A]/30 text-[#D9B98A] font-bold uppercase tracking-wider text-sm">
              <th className="pb-3 font-display text-sm sm:text-base">{t.cropHeader || 'Crop'}</th>
              <th className="pb-3 text-center text-sm sm:text-base">{t.mandiPriceHeader || 'Mandi Price'}</th>
              <th className="pb-3 text-center text-[#E9A319] text-sm sm:text-base">{t.kisanPriceHeader || 'KisanSetu Price'}</th>
              <th className="pb-3 text-right text-[#E9A319] text-sm sm:text-base">{t.farmerGainsHeader || 'Farmer Earns'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#D9B98A]/20">
            {rateData.map((row, idx) => (
              <tr
                key={row.crop}
                className={`h-14 min-h-[56px] transition-all duration-500 hover:bg-[#1F1710]/80 ${
                  hasAnimated ? 'opacity-100 translate-y-0' : 'opacity-90 translate-y-0'
                }`}
                style={{
                  transitionDelay: `${idx * 60}ms`,
                }}
              >
                {/* Crop Name */}
                <td className="py-3.5 font-bold text-[#FDFBF7] text-base sm:text-lg">
                  {row.crop}
                </td>

                {/* Mandi Rate (Struck-through) */}
                <td className="py-3.5 text-center text-[#D9B98A]/80 font-mono text-base sm:text-lg line-through tabular-nums">
                  ₹{row.mandi}
                </td>

                {/* KisanSetu Direct Rate with flap box highlight */}
                <td className="py-3.5 text-center">
                  <span className="inline-block px-3 py-1 bg-[#1F1710] border-2 border-[#E9A319]/70 rounded font-mono font-black text-[#FDFBF7] text-xl sm:text-2xl tabular-nums shadow-sm">
                    ₹{row.kisan}
                  </span>
                </td>

                {/* Farmer Gains Highlight */}
                <td className="py-3.5 text-right">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#E9A319]/20 border border-[#E9A319] rounded font-mono font-bold text-[#E9A319] text-base sm:text-lg tabular-nums">
                    <TrendingUp className="w-4 h-4 inline text-[#E9A319]" />
                    +₹{row.gain}/{row.unit}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Chalkboard Footer Note */}
      <div className="mt-4 pt-3.5 border-t border-[#D9B98A]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-sm text-[#EFE2CC]">
        <span>🌾 {t.illustrativeNote || 'Sample rates for demo • Real-time APMC feed integrated'}</span>
        <span className="font-bold text-[#E9A319] flex items-center gap-1">
          <Sparkles className="w-4 h-4" />
          <span>0% Middleman Deduction</span>
        </span>
      </div>
    </div>
  );
}
