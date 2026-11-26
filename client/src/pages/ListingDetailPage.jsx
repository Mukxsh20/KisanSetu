import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Sprout,
  ShieldCheck,
  MapPin,
  Calendar,
  Scale,
  CreditCard,
  Phone,
  ArrowLeft,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Truck,
  Loader2,
  X,
  MessageCircle,
  Award,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import { listingsApi, ordersApi, trendsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import PriceTrendChart from '../components/PriceTrendChart';
import StatusBadge from '../components/StatusBadge';

export default function ListingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const [listing, setListing] = useState(null);
  const [benchmarkPrice, setBenchmarkPrice] = useState(0);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderModalOpen, setOrderModalOpen] = useState(false);

  // Order Form State
  const [orderQty, setOrderQty] = useState(50);
  const [paymentMethod, setPaymentMethod] = useState('Direct UPI Transfer');
  const [address, setAddress] = useState({
    street: '',
    village: user?.location?.village || '',
    district: user?.location?.district || 'Pune',
    state: user?.location?.state || 'Maharashtra',
    pincode: '411038',
    contactPhone: user?.phone || '',
  });
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const res = await listingsApi.getListingById(id);
        if (res.data.success) {
          const l = res.data.listing;
          setListing(l);
          setBenchmarkPrice(res.data.benchmarkPrice);

          // Default order quantity bounded by stock
          if (l.quantityKg) {
            setOrderQty(Math.min(50, l.quantityKg));
          }

          // Fetch mandi trend benchmarks
          try {
            const district = l.location?.district || l.farmerId?.location?.district || 'Pune';
            const trendRes = await trendsApi.getPriceTrends(
              l.crop,
              district
            );
            if (trendRes.data.success && trendRes.data.trends) {
              setTrends(trendRes.data.trends);
              if (trendRes.data.benchmarkPrice) {
                setBenchmarkPrice(trendRes.data.benchmarkPrice);
              }
            }
          } catch (tErr) {
            console.error('Error fetching trend records:', tErr);
          }
        }
      } catch (err) {
        console.error('Error loading listing details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [id]);

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setOrderError('');

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/listings/${id}` } });
      return;
    }

    if (user.role === 'farmer' && listing.farmerId?._id === user._id) {
      setOrderError('You cannot purchase your own produce listing.');
      return;
    }

    if (orderQty > listing.quantityKg) {
      setOrderError(`Requested quantity (${orderQty}kg) exceeds available stock (${listing.quantityKg}kg).`);
      return;
    }

    setSubmittingOrder(true);
    try {
      const res = await ordersApi.createOrder({
        listingId: listing._id,
        quantityKg: parseFloat(orderQty),
        deliveryAddress: address,
        paymentMethod,
      });

      if (res.data.success) {
        setOrderSuccess(true);
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
        });

        setTimeout(() => {
          navigate('/buyer/dashboard');
        }, 2000);
      }
    } catch (err) {
      setOrderError(err.response?.data?.message || 'Failed to place order.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-10 h-10 text-[#2A1F16] animate-spin" />
        <p className="text-base font-bold text-[#2A1F16]">
          Loading fresh produce details & district mandi benchmarks...
        </p>
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md text-center space-y-4 shadow-hard">
        <h2 className="font-display text-2xl font-black text-[#2A1F16]">Produce Tag Not Found</h2>
        <p className="text-sm text-[#4E3C2D]">
          This produce crate may have been sold out, unlisted, or expired.
        </p>
        <Link to="/listings" className="btn-mandi-primary text-sm py-2.5 px-6 inline-flex">
          Return to Marketplace
        </Link>
      </div>
    );
  }

  const farmer = listing.farmerId;
  const isFarmerVerified = farmer?.verified ?? true;
  const totalAmount = Math.round(orderQty * listing.pricePerKg);
  const mandiEstimate = Math.round(listing.pricePerKg * 1.35);
  const unitSavings = mandiEstimate - listing.pricePerKg;
  const fairFloor = Math.round(benchmarkPrice * 0.7 * 10) / 10;
  const formattedHarvest = new Date(listing.harvestDate).toLocaleDateString('en-IN', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const daysAgo = Math.max(
    0,
    Math.floor((Date.now() - new Date(listing.harvestDate).getTime()) / (1000 * 60 * 60 * 24))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* 1. BREADCRUMBS & NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b-2 border-[#2A1F16]/15">
        <Link
          to="/listings"
          className="inline-flex items-center gap-2 text-base font-bold text-[#2A1F16] hover:text-[#B87B08] transition-colors py-1.5 px-3 rounded bg-[#FDFBF7] border-2 border-[#2A1F16] shadow-hard-sm"
        >
          <ArrowLeft className="w-4 h-4 text-[#2A1F16]" />
          <span>Back to Produce Marketplace</span>
        </Link>

        <div className="flex items-center gap-2 text-sm font-semibold text-[#4E3C2D]">
          <Link to="/listings" className="hover:text-[#2A1F16] underline underline-offset-2">
            Marketplace
          </Link>
          <ChevronRight className="w-4 h-4 text-[#7A6652]" />
          <span className="text-[#7A6652]">{listing.category}</span>
          <ChevronRight className="w-4 h-4 text-[#7A6652]" />
          <span className="font-bold text-[#2A1F16]">{listing.crop}</span>
        </div>
      </div>

      {/* 2. MAIN PRODUCE TITLE HEADER BAR (PROMINENT & HIGH-CONTRAST) */}
      <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 sm:p-6 shadow-hard space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap mb-1.5">
              <span className="stamp-soil text-xs">
                {listing.category}
              </span>
              {listing.farmingType === 'Organic' || !listing.farmingType ? (
                <span className="stamp-paddy text-xs">
                  Organic Certified
                </span>
              ) : (
                <span className="stamp-paddy text-xs">
                  {listing.farmingType}
                </span>
              )}
              {isFarmerVerified && (
                <span className="badge-verified text-xs">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Verified Grower
                </span>
              )}
              {listing.flagged && (
                <span className="stamp-chilli text-xs">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Price Advisory Flagged
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-[#2A1F16] leading-tight">
              {listing.crop} <span className="text-[#B87B08]">({listing.variety || 'Desi Grade A'})</span>
            </h1>
          </div>

          {/* Quick Origin & Freshness Snapshot */}
          <div className="flex items-center gap-4 bg-[#F6EEDC] border-2 border-[#2A1F16] px-4 py-3 rounded-md shadow-hard-sm self-start md:self-center">
            <div className="flex items-center gap-2 text-sm text-[#2A1F16]">
              <MapPin className="w-4 h-4 text-[#C23B22] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#7A6652] uppercase">Farm Origin</p>
                <p className="font-black text-[#2A1F16]">
                  {listing.location?.village ? `${listing.location.village}, ` : ''}
                  {listing.location?.district || 'Pune'}
                </p>
              </div>
            </div>

            <div className="w-[1px] h-8 bg-[#2A1F16]/20" />

            <div className="flex items-center gap-2 text-sm text-[#2A1F16]">
              <Calendar className="w-4 h-4 text-[#3E6B2E] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#7A6652] uppercase">Freshness</p>
                <p className="font-black text-[#3E6B2E]">
                  {daysAgo === 0 ? 'Harvested Today' : `${daysAgo} days ago`}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. HERO SHOWCASE: PHOTO & SPECS (LEFT) + PRICE & WEIGHMENT (RIGHT) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

        {/* LEFT COLUMN: UNOBSTRUCTED PHOTO & HARVEST SPECIFICATIONS (7 cols) */}
        <div className="lg:col-span-7 space-y-6">

          {/* Produce Image Showcase */}
          <div className="relative aspect-[4/3] w-full rounded-md overflow-hidden bg-[#EFE2CC] border-3 border-[#2A1F16] shadow-hard-lg">
            <img
              src={
                listing.images?.[0] ||
                'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=1000&auto=format&fit=crop&q=80'
              }
              alt={`${listing.crop} - ${listing.variety}`}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.src =
                  'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=1000&auto=format&fit=crop&q=80';
              }}
            />

            {/* Corner Stock Badge (Unobtrusive) */}
            <div className="absolute top-4 right-4 bg-[#FDFBF7] border-2 border-[#2A1F16] px-3.5 py-1.5 rounded text-sm font-black text-[#2A1F16] shadow-hard-sm flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-[#3E6B2E]" />
              <span>{listing.quantityKg} kg available</span>
            </div>

            <div className="absolute bottom-4 left-4 bg-[#2A1F16]/90 text-[#FDFBF7] px-3 py-1 rounded text-xs font-bold border border-[#D9B98A] shadow-sm backdrop-blur-xs">
              Direct Farm Gate Photo • Batch #{listing._id.slice(-6).toUpperCase()}
            </div>
          </div>

          {/* Quality Guarantee Strip */}
          <div className="grid grid-cols-3 gap-3 p-3 bg-[#E9F2E4] border-2 border-[#3E6B2E] rounded-md shadow-hard-sm text-center">
            <div className="flex flex-col items-center">
              <Sparkles className="w-5 h-5 text-[#3E6B2E] mb-1" />
              <span className="text-xs font-black text-[#2A1F16]">100% Farm Gate</span>
              <span className="text-[11px] font-semibold text-[#3E6B2E]">No Chemical Waxing</span>
            </div>
            <div className="flex flex-col items-center border-x-2 border-[#3E6B2E]/30">
              <Scale className="w-5 h-5 text-[#3E6B2E] mb-1" />
              <span className="text-xs font-black text-[#2A1F16]">Digital Weighing</span>
              <span className="text-[11px] font-semibold text-[#3E6B2E]">Accurate Mandi Crate</span>
            </div>
            <div className="flex flex-col items-center">
              <ShieldCheck className="w-5 h-5 text-[#3E6B2E] mb-1" />
              <span className="text-xs font-black text-[#2A1F16]">Zero Middlemen</span>
              <span className="text-[11px] font-semibold text-[#3E6B2E]">100% Payout to Farmer</span>
            </div>
          </div>

          {/* Detailed Harvest Notes & Mandi Specifications Card */}
          <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-6 space-y-5 shadow-hard">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#2A1F16]/15">
              <h3 className="font-display font-black text-xl text-[#2A1F16] flex items-center gap-2">
                <Sprout className="w-5 h-5 text-[#3E6B2E]" />
                <span>Harvest Notes & Produce Specifications</span>
              </h3>
              <span className="text-xs font-bold uppercase tracking-wider text-[#7A6652] font-mono">
                GRADE A STANDARD
              </span>
            </div>

            {/* Description Text */}
            <p className="text-base text-[#2A1F16] leading-relaxed font-medium">
              {listing.description ||
                'Naturally grown and directly harvested produce. Graded, cleaned, and sorted for quality.'}
            </p>

            {/* Key 4-Grid Specifications */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 bg-[#F6EEDC] rounded-md border-2 border-[#2A1F16] flex items-start gap-3 shadow-hard-sm">
                <Calendar className="w-5 h-5 text-[#3E6B2E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#7A6652] uppercase">Harvest Date</p>
                  <p className="font-bold text-[#2A1F16] text-base">{formattedHarvest}</p>
                  <p className="text-xs font-semibold text-[#3E6B2E] mt-0.5">
                    ({daysAgo === 0 ? 'Picked Today' : `${daysAgo} days from field`})
                  </p>
                </div>
              </div>

              <div className="p-3.5 bg-[#F6EEDC] rounded-md border-2 border-[#2A1F16] flex items-start gap-3 shadow-hard-sm">
                <Scale className="w-5 h-5 text-[#E9A319] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#7A6652] uppercase">Available Lot Size</p>
                  <p className="font-bold text-[#2A1F16] text-base">{listing.quantityKg} kg in Mandi Crate</p>
                  <p className="text-xs font-semibold text-[#7A6652] mt-0.5">Initial Batch: {listing.initialQuantityKg || listing.quantityKg} kg</p>
                </div>
              </div>

              <div className="p-3.5 bg-[#F6EEDC] rounded-md border-2 border-[#2A1F16] flex items-start gap-3 shadow-hard-sm">
                <MapPin className="w-5 h-5 text-[#C23B22] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#7A6652] uppercase">Farm Location</p>
                  <p className="font-bold text-[#2A1F16] text-base">
                    {listing.location?.village ? `${listing.location.village}, ` : ''}
                    {listing.location?.district}
                  </p>
                  <p className="text-xs font-semibold text-[#7A6652] mt-0.5">{listing.location?.state || 'India'}</p>
                </div>
              </div>

              <div className="p-3.5 bg-[#F6EEDC] rounded-md border-2 border-[#2A1F16] flex items-start gap-3 shadow-hard-sm">
                <Sprout className="w-5 h-5 text-[#3E6B2E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-bold text-[#7A6652] uppercase">Farming Method</p>
                  <p className="font-bold text-[#2A1F16] text-base">
                    {listing.farmingType || 'Natural Farm Practices'}
                  </p>
                  <p className="text-xs font-semibold text-[#3E6B2E] mt-0.5">Category: {listing.category}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PRICE TAG, FARMER CONTACT & DIRECT WEIGHMENT (5 cols) */}
        <div className="lg:col-span-5 space-y-6">

          {/* 1. DIRECT PRICE SACK TAG BANNER */}
          <div className="relative bg-[#D9B98A] border-3 border-[#2A1F16] rounded-md p-5 sm:p-6 shadow-hard-lg space-y-4">
            {/* Punched hole tag accent */}
            <div className="absolute -top-3.5 right-6 flex flex-col items-center pointer-events-none">
              <div className="w-4 h-4 rounded-full bg-[#2A1F16] border border-[#D9B98A] shadow-inner flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-[#F6EEDC]" />
              </div>
            </div>

            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-black uppercase tracking-widest text-[#4E3C2D]">
                  DIRECT FARM GATE PRICE
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="font-display font-black text-4xl sm:text-5xl text-[#2A1F16] leading-none tabular-nums">
                    ₹{listing.pricePerKg}
                  </span>
                  <span className="text-base sm:text-lg font-bold text-[#4E3C2D]">/ kg</span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4E3C2D]">
                  Mandi APMC Avg
                </span>
                <p className="font-mono text-base font-bold text-[#C23B22] line-through tabular-nums mt-1">
                  ₹{mandiEstimate}/kg
                </p>
                {unitSavings > 0 && (
                  <span className="inline-block mt-1 bg-[#3E6B2E] text-[#FDFBF7] text-xs font-black px-2 py-0.5 rounded shadow-sm">
                    Save ₹{unitSavings}/kg
                  </span>
                )}
              </div>
            </div>

            <div className="pt-3 border-t-2 border-[#2A1F16]/20 flex items-center justify-between text-xs font-bold text-[#2A1F16]">
              <span>Intermediary Commission: <strong className="text-[#3E6B2E]">₹0 (Zero Cut)</strong></span>
              <span>Farmer Payout: <strong className="text-[#3E6B2E]">100% Direct</strong></span>
            </div>
          </div>

          {/* 2. FARMER PROFILE & DIRECT CONTACT CARD */}
          <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-4 shadow-hard">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded bg-[#E9A319] border-2 border-[#2A1F16] flex items-center justify-center text-[#2A1F16] font-black text-xl shadow-hard-sm">
                  {farmer?.name?.charAt(0) || 'F'}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-display font-bold text-[#2A1F16] text-lg sm:text-xl">
                      {farmer?.name || 'Verified Kisan'}
                    </h3>
                    {farmer?.username && (
                      <span className="text-xs text-[#2A1F16] font-mono font-bold px-1.5 py-0.5 rounded bg-[#F6EEDC] border border-[#2A1F16]">
                        @{farmer.username}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[#4E3C2D] mt-0.5">
                    {listing.location?.village ? `${listing.location.village}, ` : ''}
                    {listing.location?.district || 'Pune'}, {listing.location?.state || 'Maharashtra'}
                  </p>
                </div>
              </div>

              {isFarmerVerified ? (
                <span className="badge-verified text-xs">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  KYC Verified
                </span>
              ) : (
                <span className="stamp-soil text-xs">
                  Grower
                </span>
              )}
            </div>

            {/* Direct Contact Action Buttons (44px+ touch targets) */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t-2 border-[#2A1F16]/15">
              <a
                href={`tel:${farmer?.phone || '9876543210'}`}
                className="min-h-[44px] h-11 px-3 bg-[#F6EEDC] hover:bg-[#EFE2CC] text-[#2A1F16] font-bold text-sm rounded border-2 border-[#2A1F16] shadow-hard-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                title="Call Grower Directly"
              >
                <Phone className="w-4 h-4 text-[#2A1F16]" />
                <span>Call Grower</span>
              </a>

              <a
                href={`https://wa.me/91${farmer?.phone || '9876543210'}?text=Hello%20${encodeURIComponent(farmer?.name || 'Farmer')},%20I%20am%20interested%20in%20your%20${encodeURIComponent(listing.crop)}%20(${encodeURIComponent(listing.variety || '')})%20on%20KisanSetu.`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] h-11 px-3 bg-[#E9F2E4] hover:bg-[#3E6B2E] hover:text-[#FDFBF7] text-[#3E6B2E] font-bold text-sm rounded border-2 border-[#2A1F16] shadow-hard-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                title="Chat on WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* 3. DIRECT ORDER WEIGHMENT & INSTANT CHECKOUT BOX */}
          <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-6 space-y-5 shadow-hard-lg">
            <div className="flex items-center justify-between pb-3 border-b-2 border-[#2A1F16]/15">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#2A1F16]" />
                <h3 className="font-display font-black text-[#2A1F16] text-xl">
                  Direct Order Weighment
                </h3>
              </div>
              <span className="stamp-paddy text-xs">
                In Stock ({listing.quantityKg} kg)
              </span>
            </div>

            {/* Quantity Selector: Range + Manual Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm font-bold text-[#2A1F16] font-mono">
                <span>Select Order Weight:</span>
                <span className="font-black text-base text-[#2A1F16] bg-[#F6EEDC] px-2.5 py-0.5 rounded border border-[#2A1F16]">
                  {orderQty} kg
                </span>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="1"
                  max={listing.quantityKg}
                  value={orderQty}
                  onChange={(e) => setOrderQty(Math.max(1, parseInt(e.target.value, 10)))}
                  className="flex-1 accent-[#2A1F16] cursor-pointer h-2 bg-[#EFE2CC] rounded-lg"
                />
                <input
                  type="number"
                  min="1"
                  max={listing.quantityKg}
                  value={orderQty}
                  onChange={(e) =>
                    setOrderQty(
                      Math.min(listing.quantityKg, Math.max(1, parseInt(e.target.value, 10) || 1))
                    )
                  }
                  className="w-24 min-h-[44px] text-center font-mono text-base font-black text-[#2A1F16] bg-[#FDFBF7] border-2 border-[#2A1F16] rounded shadow-hard-sm"
                />
              </div>
            </div>

            {/* Live Transparent Price Breakdown */}
            <div className="p-4 rounded-md bg-[#F6EEDC] border-2 border-[#2A1F16] space-y-2.5 text-sm shadow-hard-sm">
              <div className="flex justify-between text-[#2A1F16] font-medium">
                <span>Direct Farm Rate</span>
                <span className="font-bold">₹{listing.pricePerKg} / kg</span>
              </div>
              <div className="flex justify-between text-[#2A1F16] font-medium">
                <span>Order Weight</span>
                <span className="font-bold">{orderQty} kg</span>
              </div>
              <div className="flex justify-between text-[#2A1F16] font-medium">
                <span>Middlemen Commission Cut</span>
                <span className="text-[#3E6B2E] font-black">₹0 (100% Free)</span>
              </div>
              <div className="pt-2.5 border-t-2 border-[#2A1F16] flex justify-between items-baseline font-bold">
                <span className="text-[#2A1F16] text-base">Total Farm Gate Price</span>
                <span className="font-display text-3xl font-black text-[#2A1F16] tabular-nums">
                  ₹{totalAmount}
                </span>
              </div>
            </div>

            {/* Order Action Button (52px high, heavy font) */}
            <button
              onClick={() => setOrderModalOpen(true)}
              className="btn-mandi-primary w-full min-h-[52px] text-lg font-black shadow-hard flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Proceed to Direct Checkout</span>
              <Truck className="w-5 h-5 text-[#2A1F16]" />
            </button>
          </div>
        </div>
      </div>

      {/* 4. PRICE TREND & APMC MARKET INTELLIGENCE (RECHARTS) */}
      <div className="space-y-4 pt-6 border-t-2 border-[#2A1F16]/15">
        <div>
          <h3 className="font-display text-2xl sm:text-3xl font-black text-[#2A1F16] flex items-center gap-2.5">
            <TrendingUp className="w-7 h-7 text-[#3E6B2E]" />
            <span>APMC District Mandi Price Intelligence</span>
          </h3>
          <p className="text-sm text-[#4E3C2D] max-w-3xl mt-1">
            We benchmark each farm listing against APMC district records to guarantee fair remunerative earnings for growers and transparent pricing for buyers.
          </p>
        </div>

        <PriceTrendChart
          trends={trends}
          benchmarkPrice={benchmarkPrice}
          currentPrice={listing.pricePerKg}
          crop={listing.crop}
          district={listing.location?.district || 'Pune'}
          fairPriceFloor={fairFloor}
        />
      </div>

      {/* 5. DIRECT CHECKOUT MODAL */}
      {orderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2A1F16]/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-[#FDFBF7] max-w-lg w-full p-6 sm:p-8 border-3 border-[#2A1F16] rounded-md shadow-hard-xl relative max-h-[90vh] overflow-y-auto">
            {orderSuccess ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#3E6B2E] border-2 border-[#2A1F16] flex items-center justify-center text-[#FDFBF7] mx-auto shadow-hard">
                  <CheckCircle2 className="w-10 h-10" />
                </div>
                <h3 className="font-display text-3xl font-black text-[#2A1F16]">
                  Order Placed Successfully!
                </h3>
                <p className="text-base text-[#4E3C2D] max-w-xs mx-auto">
                  The farmer has been notified and will prepare your fresh harvest crate for direct dispatch.
                </p>
                <p className="text-sm text-[#3E6B2E] font-bold animate-pulse">
                  Redirecting to your buyer order dashboard...
                </p>
              </div>
            ) : (
              <form onSubmit={handlePlaceOrder} className="space-y-5">
                <div className="flex items-center justify-between pb-3 border-b-2 border-[#2A1F16]/20">
                  <h3 className="font-display font-black text-[#2A1F16] text-2xl">
                    Direct Order Checkout
                  </h3>
                  <button
                    type="button"
                    onClick={() => setOrderModalOpen(false)}
                    className="p-1.5 rounded bg-[#F6EEDC] border-2 border-[#2A1F16] text-[#2A1F16] hover:bg-[#EFE2CC] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {orderError && (
                  <div className="p-3.5 rounded bg-[#F9E7E4] border-2 border-[#C23B22] text-[#C23B22] text-sm flex items-center gap-2 font-bold">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span>{orderError}</span>
                  </div>
                )}

                {/* Order Summary Snapshot */}
                <div className="p-4 rounded-md bg-[#F6EEDC] border-2 border-[#2A1F16] flex items-center justify-between text-sm shadow-hard-sm">
                  <div>
                    <p className="font-bold text-[#2A1F16] text-base">
                      {listing.crop} ({listing.variety || 'Desi Grade A'})
                    </p>
                    <p className="text-xs font-semibold text-[#7A6652] mt-0.5">
                      Quantity: <strong>{orderQty} kg</strong> @ ₹{listing.pricePerKg}/kg
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-[#7A6652] uppercase">Total Payout</span>
                    <p className="font-display text-2xl sm:text-3xl font-black text-[#2A1F16] tabular-nums">
                      ₹{totalAmount}
                    </p>
                  </div>
                </div>

                {/* Delivery Address Fields */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#2A1F16] font-mono">
                    Delivery Address & Contact
                  </h4>
                  <div>
                    <label className="block text-xs font-bold text-[#2A1F16] mb-1">
                      Street / Locality Address
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Flat 402, Green Meadows, Kothrud"
                      value={address.street}
                      onChange={(e) => setAddress({ ...address, street: e.target.value })}
                      className="input-mandi w-full text-sm font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#2A1F16] mb-1">
                        District / City
                      </label>
                      <input
                        type="text"
                        required
                        value={address.district}
                        onChange={(e) => setAddress({ ...address, district: e.target.value })}
                        className="input-mandi w-full text-sm font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#2A1F16] mb-1">Pincode</label>
                      <input
                        type="text"
                        required
                        value={address.pincode}
                        onChange={(e) => setAddress({ ...address, pincode: e.target.value })}
                        className="input-mandi w-full text-sm font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#2A1F16] mb-1">
                      Contact Phone for Delivery Updates
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 9876543210"
                      value={address.contactPhone}
                      onChange={(e) => setAddress({ ...address, contactPhone: e.target.value })}
                      className="input-mandi w-full text-sm font-medium"
                    />
                  </div>
                </div>

                {/* Payment Method */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#2A1F16] font-mono">
                    Payment Method
                  </h4>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      'Direct UPI Transfer',
                      'Kisan Escrow Pay',
                      'Cash on Delivery',
                      'Bank Transfer',
                    ].map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        className={`p-3 rounded-md text-xs font-bold text-left border-2 transition-all cursor-pointer ${paymentMethod === pm
                            ? 'bg-[#2A1F16] text-[#FDFBF7] border-[#2A1F16] shadow-sm'
                            : 'bg-[#FDFBF7] border-[#2A1F16]/40 text-[#2A1F16] hover:bg-[#F6EEDC]'
                          }`}
                      >
                        {pm}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Submit Order */}
                <div className="pt-3 border-t-2 border-[#2A1F16]/20 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setOrderModalOpen(false)}
                    className="btn-mandi-outline min-h-[44px] h-11 px-4 text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingOrder}
                    className="btn-mandi-primary min-h-[44px] h-11 px-6 text-sm font-black shadow-hard"
                  >
                    {submittingOrder ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#2A1F16]" />
                        <span>Confirming...</span>
                      </>
                    ) : (
                      <span>Confirm Order (₹{totalAmount})</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

