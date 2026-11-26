import React, { useEffect, useState, useRef } from 'react';
import {
  TrendingDown,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  HeartHandshake,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function PriceJourney() {
  const { t } = useLanguage();
  const [inView, setInView] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={containerRef}
      id="price-journey"
      className="scroll-mt-28 space-y-6"
    >
      {/* Section Header */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 pb-2 border-b-2 border-[#2A1F16]/20">
        <div>
          <div className="flex items-center gap-2">
            <span className="stamp-soil font-bold">
              Direct vs Intermediary Breakdown
            </span>
            <span className="text-xs font-bold text-[#7A6652] bg-[#EFE2CC] px-2.5 py-0.5 rounded border border-[#2A1F16]/30">
              Illustrative example (1kg Tomato)
            </span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-[#2A1F16] mt-1">
            {t.priceJourneyTitle || 'Where Does Your Food Money Go?'}
          </h2>
          <p className="text-base text-[#4E3C2D] mt-2 max-w-2xl">
            {t.priceJourneySubtitle ||
              'Traditional supply chains leak 65% of produce value across intermediate brokers and handling markups.'}
          </p>
        </div>
      </div>

      {/* 1. TRADITIONAL 5-STEP BROKER CHAIN WITH SVG PATH */}
      <div className="bg-[#FAF3E8] border-2 border-[#2A1F16] rounded-md p-5 sm:p-7 shadow-hard relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b-2 border-[#2A1F16]/20 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-3.5 h-3.5 rounded-full bg-[#C23B22]" />
            <h3 className="font-display font-black text-xl text-[#C23B22]">
              {t.traditionalChain || 'Traditional Mandi Chain (5 to 7 Days)'}
            </h3>
          </div>
          <span className="stamp-chilli text-xs font-bold">
            65% Middlemen Leakage • Aged Produce
          </span>
        </div>

        {/* Desktop Horizontal SVG Connecting Path */}
        <div className="hidden lg:block relative mb-6 px-10">
          <svg className="w-full h-8 overflow-visible" viewBox="0 0 800 30" fill="none">
            <path
              d="M 10 15 L 790 15"
              stroke="#C23B22"
              strokeWidth="3"
              strokeDasharray="6 6"
              className={inView ? 'transition-all duration-1000 stroke-[#C23B22]' : 'opacity-30'}
            />
            {/* 5 Stop Markers */}
            {[10, 205, 400, 595, 790].map((cx, idx) => (
              <g key={idx}>
                <circle cx={cx} cy="15" r="7" fill="#FDFBF7" stroke="#C23B22" strokeWidth="3" />
                <circle cx={cx} cy="15" r="3" fill="#C23B22" />
              </g>
            ))}
          </svg>
        </div>

        {/* 5 Stop Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          
          {/* Stop 1: Farmer */}
          <div className="bg-[#FDFBF7] border-2 border-[#2A1F16] rounded p-4 shadow-hard-sm flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A6652] font-mono">
                Step 1 • Field
              </span>
              <h4 className="font-display font-bold text-lg text-[#2A1F16] mt-1">
                👨‍🌾 Farmer
              </h4>
              <p className="text-xs text-[#7A6652] mt-1">Grows & harvests 100% of the crop</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#2A1F16]/20">
              <span className="font-mono font-black text-2xl text-[#C23B22] tabular-nums">₹35</span>
              <span className="text-xs font-bold text-[#7A6652] ml-1">earned</span>
            </div>
          </div>

          {/* Stop 2: Commission Agent */}
          <div className="bg-[#EFE2CC] border-2 border-dashed border-[#2A1F16]/70 rounded p-4 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A6652] font-mono">
                Step 2 • Mandi
              </span>
              <h4 className="font-display font-bold text-lg text-[#2A1F16] mt-1">
                🏛️ Broker / Arhatia
              </h4>
              <p className="text-xs text-[#7A6652] mt-1">Auction fee, cartage & weighing cut</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#2A1F16]/20">
              <span className="font-mono font-bold text-base text-[#2A1F16] tabular-nums">+₹15 cut</span>
              <span className="text-xs text-[#7A6652] block font-semibold">Running: ₹50</span>
            </div>
          </div>

          {/* Stop 3: Regional Trader */}
          <div className="bg-[#EFE2CC] border-2 border-dashed border-[#2A1F16]/70 rounded p-4 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A6652] font-mono">
                Step 3 • Transit
              </span>
              <h4 className="font-display font-bold text-lg text-[#2A1F16] mt-1">
                🚚 Wholesaler
              </h4>
              <p className="text-xs text-[#7A6652] mt-1">Bulk cold storage & transit markup</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#2A1F16]/20">
              <span className="font-mono font-bold text-base text-[#2A1F16] tabular-nums">+₹20 cut</span>
              <span className="text-xs text-[#7A6652] block font-semibold">Running: ₹70</span>
            </div>
          </div>

          {/* Stop 4: City Retailer */}
          <div className="bg-[#EFE2CC] border-2 border-dashed border-[#2A1F16]/70 rounded p-4 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A6652] font-mono">
                Step 4 • Shop
              </span>
              <h4 className="font-display font-bold text-lg text-[#2A1F16] mt-1">
                🏪 City Retailer
              </h4>
              <p className="text-xs text-[#7A6652] mt-1">Store margin & wastage buffer</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#2A1F16]/20">
              <span className="font-mono font-bold text-base text-[#2A1F16] tabular-nums">+₹30 cut</span>
              <span className="text-xs text-[#7A6652] block font-semibold">Running: ₹100</span>
            </div>
          </div>

          {/* Stop 5: End Buyer */}
          <div className="bg-[#F9E7E4] border-2 border-[#C23B22] rounded p-4 shadow-hard-sm flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#C23B22] font-mono">
                Step 5 • Consumer
              </span>
              <h4 className="font-display font-bold text-lg text-[#C23B22] mt-1">
                🛒 End Consumer
              </h4>
              <p className="text-xs text-[#7A6652] mt-1">Pays 3x price for 5-day old produce</p>
            </div>
            <div className="mt-4 pt-3 border-t border-[#C23B22]/30">
              <span className="font-mono font-black text-2xl text-[#C23B22] tabular-nums">₹100</span>
              <span className="text-xs text-[#C23B22] font-bold block">₹65 lost in middle</span>
            </div>
          </div>

        </div>
      </div>

      {/* 2. KISANSETU 2-STEP DIRECT PATH */}
      <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 sm:p-7 shadow-hard-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b-2 border-[#2A1F16]/20 mb-6">
          <div className="flex items-center gap-2">
            <div className="w-3.5 h-3.5 rounded-full bg-[#3E6B2E]" />
            <h3 className="font-display font-black text-xl sm:text-2xl text-[#3E6B2E]">
              {t.directChain || 'KisanSetu Direct Digital Mandi (Same-Day / 24h)'}
            </h3>
          </div>
          <span className="stamp-paddy text-xs font-bold">
            0% Brokerage Cut • 100% Farm Transparency
          </span>
        </div>

        {/* 2-Step Comparison Flow */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          
          {/* Direct Step 1: Farmer Gets ₹75 */}
          <div className="bg-[#FAF3E8] border-2 border-[#2A1F16] rounded-md p-6 shadow-hard-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="stamp-paddy text-xs font-bold">
                  +114% Farmer Income
                </span>
                <span className="text-xs font-bold text-[#7A6652] font-mono">
                  Direct Farm Gate
                </span>
              </div>
              <h4 className="font-display font-bold text-2xl text-[#2A1F16]">
                👨‍🌾 Farmer Receives ₹75 / kg
              </h4>
              <p className="text-sm text-[#4E3C2D] mt-2 leading-relaxed">
                Farmer sets fair prices based on live district benchmarks. Full weighment payment is credited to their UPI/Bank within 24 hours.
              </p>
            </div>
            <div className="mt-5 pt-3 border-t-2 border-[#2A1F16]/20 flex items-center justify-between">
              <span className="font-mono font-black text-3xl text-[#3E6B2E] tabular-nums">
                ₹75
              </span>
              <span className="text-sm font-bold text-[#3E6B2E] bg-[#E9F2E4] px-3 py-1 rounded border border-[#3E6B2E]">
                +₹40 Extra vs Old Mandi
              </span>
            </div>
          </div>

          {/* Direct Step 2: Consumer Pays ₹80 */}
          <div className="bg-[#E9F2E4] border-2 border-[#2A1F16] rounded-md p-6 shadow-hard-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="stamp-paddy text-xs font-bold">
                  Buyer Saves ₹20 / kg
                </span>
                <span className="text-xs font-bold text-[#3E6B2E] font-mono">
                  Morning Harvest Fresh
                </span>
              </div>
              <h4 className="font-display font-bold text-2xl text-[#2A1F16]">
                🛒 Consumer Pays ₹80 / kg
              </h4>
              <p className="text-sm text-[#4E3C2D] mt-2 leading-relaxed">
                Buyers get garden-fresh harvest within 24–48 hours of pluck, saving ₹20 compared to retail stores while supporting Indian farm families.
              </p>
            </div>
            <div className="mt-5 pt-3 border-t-2 border-[#2A1F16]/20 flex items-center justify-between">
              <span className="font-mono font-black text-3xl text-[#2A1F16] tabular-nums">
                ₹80
              </span>
              <span className="text-sm font-bold text-[#2A1F16] bg-[#FDFBF7] px-3 py-1 rounded border border-[#2A1F16]">
                20% Direct Savings
              </span>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
