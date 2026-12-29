import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function PriceTrendChart({
  trends = [],
  benchmarkPrice = 0,
  currentPrice = 0,
  crop = 'Produce',
  district = 'District',
  fairPriceFloor = 0,
}) {
  if (!trends || trends.length === 0) {
    return (
      <div className="h-64 flex flex-col items-center justify-center text-[#4E3C2D] bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-6 shadow-hard">
        <TrendingUp className="w-10 h-10 text-[#2A1F16] mb-2" />
        <p className="text-base font-bold text-[#2A1F16]">
          Historical mandi price records are being synchronized for {district}.
        </p>
      </div>
    );
  }

  const isDistressSale = currentPrice > 0 && fairPriceFloor > 0 && currentPrice < fairPriceFloor;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-[#FDFBF7] border-2 border-[#2A1F16] p-3 rounded shadow-hard-sm text-xs space-y-1">
          <p className="font-bold text-[#2A1F16] mb-1 font-mono">{data.date}</p>
          <p className="text-[#3E6B2E] font-bold">
            Avg Mandi Price: <span className="text-[#2A1F16] font-black">₹{data.avgPrice}/kg</span>
          </p>
          <p className="text-[#7A6652] text-xs">
            Range: ₹{data.minPrice} - ₹{data.maxPrice}/kg
          </p>
          {currentPrice > 0 && (
            <p className="text-[#2A1F16] text-xs pt-1 border-t border-[#2A1F16]/20 font-bold">
              Current Farm Price: <strong className="text-[#B87B08]">₹{currentPrice}/kg</strong>
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-6 space-y-5 shadow-hard">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#3E6B2E]" />
            <h4 className="font-display font-bold text-[#2A1F16] text-lg sm:text-xl">
              Six-month price trend: {crop} ({district})
            </h4>
          </div>
          <p className="text-xs font-semibold text-[#7A6652] mt-0.5">
            Indicative prices per kilogram
          </p>
        </div>

        {/* Benchmark Indicators */}
        <div className="flex items-center gap-4 text-xs font-bold flex-wrap">
          <div className="flex items-center gap-1.5 bg-[#F6EEDC] px-2.5 py-1 rounded border border-[#2A1F16]">
            <span className="w-3 h-3 rounded-full bg-[#3E6B2E] border border-[#2A1F16]" />
            <span className="text-[#2A1F16]">
              Benchmark: <strong className="text-[#3E6B2E] text-sm">₹{benchmarkPrice}/kg</strong>
            </span>
          </div>
          {fairPriceFloor > 0 && (
            <div className="flex items-center gap-1.5 bg-[#F6EEDC] px-2.5 py-1 rounded border border-[#2A1F16]">
              <span className="w-3 h-3 rounded-full bg-[#C23B22] border border-[#2A1F16]" />
              <span className="text-[#2A1F16]">
                Fair Floor (70%):{' '}
                <strong className="text-[#C23B22] text-sm">₹{fairPriceFloor}/kg</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Chart Area */}
      <div className="h-64 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={trends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="priceGradientMandi" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#D9B98A" stopOpacity={0.8} />
                <stop offset="95%" stopColor="#F6EEDC" stopOpacity={0.1} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="#EADDC3" vertical={false} />

            <XAxis
              dataKey="date"
              stroke="#2A1F16"
              fontSize={12}
              fontWeight={600}
              tickLine={false}
              axisLine={{ stroke: '#2A1F16', strokeWidth: 1.5 }}
            />
            <YAxis
              stroke="#2A1F16"
              fontSize={12}
              fontWeight={600}
              tickLine={false}
              axisLine={{ stroke: '#2A1F16', strokeWidth: 1.5 }}
              tickFormatter={(val) => `₹${val}`}
            />

            <Tooltip content={<CustomTooltip />} />

            {/* Reference Line for District Benchmark */}
            {benchmarkPrice > 0 && (
              <ReferenceLine
                y={benchmarkPrice}
                stroke="#3E6B2E"
                strokeWidth={2}
                strokeDasharray="4 4"
                label={{
                  value: `Benchmark ₹${benchmarkPrice}`,
                  fill: '#3E6B2E',
                  fontSize: 11,
                  fontWeight: 'bold',
                  position: 'insideTopRight',
                }}
              />
            )}

            {/* Reference Line for Fair Price Floor */}
            {fairPriceFloor > 0 && (
              <ReferenceLine
                y={fairPriceFloor}
                stroke="#C23B22"
                strokeWidth={2}
                strokeDasharray="3 3"
                label={{
                  value: `Floor ₹${fairPriceFloor}`,
                  fill: '#C23B22',
                  fontSize: 11,
                  fontWeight: 'bold',
                  position: 'insideBottomRight',
                }}
              />
            )}

            <Area
              isAnimationActive={false}
              dot={trends.length === 1}
              type="monotone"
              dataKey="avgPrice"
              stroke="#2A1F16"
              strokeWidth={2.5}
              fillOpacity={1}
              fill="url(#priceGradientMandi)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Advisory Insight Pill */}
      {currentPrice > 0 && (
        <div
          className={`p-4 rounded-md text-sm flex items-center gap-3 border-2 shadow-hard-sm ${
            isDistressSale
              ? 'bg-[#F9E7E4] border-[#C23B22] text-[#C23B22]'
              : 'bg-[#E9F2E4] border-[#3E6B2E] text-[#3E6B2E]'
          }`}
        >
          {isDistressSale ? (
            <AlertTriangle className="w-5 h-5 text-[#C23B22] shrink-0" />
          ) : (
            <CheckCircle2 className="w-5 h-5 text-[#3E6B2E] shrink-0" />
          )}
          <div className="font-semibold text-sm leading-relaxed">
            {isDistressSale ? (
              <p>
                <strong className="font-black">Fair-Price Advisory:</strong> This listing is priced
                at <strong>₹{currentPrice}/kg</strong>, which is below the district fair-price floor
                of <strong>₹{fairPriceFloor}/kg</strong> (distress-sale threshold). Buyers are
                encouraged to purchase directly to support the grower.
              </p>
            ) : (
              <p>
                <strong className="font-black">Fair-Price Verified:</strong> This direct price of{' '}
                <strong>₹{currentPrice}/kg</strong> is within a healthy, remunerative market range
                compared to the district APMC benchmark of <strong>₹{benchmarkPrice}/kg</strong>.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
