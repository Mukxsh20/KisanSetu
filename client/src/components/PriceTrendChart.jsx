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

export default function PriceTrendChart({
  trends = [],
  benchmarkPrice = 0,
  currentPrice = 0,
  crop = 'Produce',
  district = 'District',
  fairPriceFloor = 0,
}) {
  if (!trends?.length) return null;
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
    <div className="priceGraph">
      <p className="row wrap">
        <b>Benchmark ₹{benchmarkPrice}/kg</b>
        {fairPriceFloor > 0 && <span>70% threshold ₹{fairPriceFloor}/kg</span>}
      </p>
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

      {isDistressSale && (
        <p className="changed">This price is below 70% of the district benchmark.</p>
      )}
    </div>
  );
}
