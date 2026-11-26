import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Users,
  Package,
  DollarSign,
  CheckCircle2,
  XCircle,
  TrendingUp,
  MapPin,
  Clock,
  Sparkles,
  Award,
  Layers,
  Phone,
  Scale,
  RefreshCw,
  Loader2,
  Banknote,
} from 'lucide-react';
import { adminApi } from '../api/client';
import StatusBadge from '../components/StatusBadge';
import Toast from '../components/Toast';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('kyc'); // 'kyc' | 'flagged' | 'overview'

  const [stats, setStats] = useState(null);
  const [pendingFarmers, setPendingFarmers] = useState([]);
  const [flaggedListings, setFlaggedListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, farmersRes, flaggedRes] = await Promise.all([
        adminApi.getStats(),
        adminApi.getPendingFarmers(),
        adminApi.getFlaggedListings(),
      ]);

      if (statsRes.data?.success) setStats(statsRes.data.stats || null);
      if (farmersRes.data?.success) setPendingFarmers(farmersRes.data.farmers || []);
      if (flaggedRes.data?.success) setFlaggedListings(flaggedRes.data.listings || []);
    } catch (err) {
      console.error('Error loading admin portal data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleVerifyFarmer = async (farmerId, verified = true) => {
    setProcessingId(farmerId);
    try {
      const res = await adminApi.verifyFarmer(farmerId, {
        verified,
        note: 'Approved by KisanSetu National Mandi Verification Officer',
      });
      if (res.data?.success) {
        setToast({
          type: 'success',
          title: 'KYC Verified',
          message: res.data.message || 'Farmer account verified successfully.',
        });
        loadAdminData();
      }
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Verification Failed',
        message: err.response?.data?.message || 'Verification update failed.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleUnflagListing = async (listingId) => {
    setProcessingId(listingId);
    try {
      const res = await adminApi.unflagListing(listingId);
      if (res.data?.success) {
        setToast({
          type: 'success',
          title: 'Distress Flag Cleared',
          message: 'Listing flag cleared by admin officer.',
        });
        loadAdminData();
      }
    } catch (err) {
      setToast({
        type: 'error',
        title: 'Error',
        message: 'Failed to unflag listing.',
      });
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Toast Feedback */}
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b-2 border-[#2A1F16]/15">
        <div>
          <span className="stamp-chilli font-bold mb-1 inline-block">
            National Agri Mandi Oversight
          </span>
          <div className="flex items-center gap-2.5 mt-1 flex-wrap">
            <h1 className="text-3xl sm:text-4xl font-display font-black text-[#2A1F16]">
              Admin Command Center
            </h1>
            <span className="stamp-soil text-xs font-bold">
              KYC & Price Corridor Review
            </span>
          </div>
          <p className="text-sm text-[#4E3C2D] mt-1 font-medium">
            Supervise statistical price anomalies, review farmer land KYC accreditations, and monitor national platform GMV
          </p>
        </div>

        <button
          onClick={loadAdminData}
          className="btn-mandi-secondary min-h-[40px] text-xs py-2 px-3.5 self-start sm:self-auto font-mono font-bold cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-[#2A1F16]" />
          <span>Refresh Platform Stats</span>
        </button>
      </div>

      {/* STATS TILES (4-Grid Synchronized with Buyer and Farmer Dashboards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Platform Gross GMV</span>
            <Banknote className="w-5 h-5 text-[#3E6B2E]" />
          </div>
          <p className="text-3xl font-display font-black text-[#3E6B2E]">
            ₹{stats?.totalGMV?.toLocaleString('en-IN') || 0}
          </p>
          <p className="text-xs text-[#4E3C2D] font-medium">Across {stats?.totalOrders || 0} direct orders</p>
        </div>

        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Pending Farmer KYC</span>
            <ShieldCheck className="w-5 h-5 text-[#E9A319]" />
          </div>
          <p className="text-3xl font-display font-black text-[#2A1F16]">
            {stats?.pendingFarmers || 0}
          </p>
          <p className="text-xs text-[#4E3C2D] font-medium">
            {stats?.verifiedFarmers || 0} farmers accredited
          </p>
        </div>

        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Distress Price Outliers</span>
            <AlertTriangle className="w-5 h-5 text-[#C23B22]" />
          </div>
          <p className="text-3xl font-display font-black text-[#C23B22]">
            {stats?.flaggedListings || 0}
          </p>
          <p className="text-xs text-[#4E3C2D] font-medium">&gt;30% below district benchmark</p>
        </div>

        <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md p-5 space-y-1 shadow-hard">
          <div className="flex items-center justify-between text-[#7A6652] text-xs font-bold font-mono">
            <span>Live Produce Listings</span>
            <Package className="w-5 h-5 text-[#3E6B2E]" />
          </div>
          <p className="text-3xl font-display font-black text-[#2A1F16]">
            {stats?.activeListings || 0}
          </p>
          <p className="text-xs text-[#4E3C2D] font-medium">
            {stats?.totalBuyers || 0} registered buyers
          </p>
        </div>
      </div>

      {/* DASHBOARD TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('kyc')}
          className={`min-h-[40px] px-4 py-2 rounded text-xs font-bold transition-all border-2 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'kyc'
              ? 'bg-[#2A1F16] text-[#FDFBF7] border-[#2A1F16] shadow-hard-sm'
              : 'bg-[#FDFBF7] text-[#2A1F16] border-[#2A1F16]/30 hover:bg-[#F6EEDC]'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Farmer KYC Verification ({pendingFarmers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('flagged')}
          className={`min-h-[40px] px-4 py-2 rounded text-xs font-bold transition-all border-2 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'flagged'
              ? 'bg-[#2A1F16] text-[#FDFBF7] border-[#2A1F16] shadow-hard-sm'
              : 'bg-[#FDFBF7] text-[#2A1F16] border-[#2A1F16]/30 hover:bg-[#F6EEDC]'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-[#E9A319]" />
          <span>Fair-Price Outlier Center ({flaggedListings.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('overview')}
          className={`min-h-[40px] px-4 py-2 rounded text-xs font-bold transition-all border-2 flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            activeTab === 'overview'
              ? 'bg-[#2A1F16] text-[#FDFBF7] border-[#2A1F16] shadow-hard-sm'
              : 'bg-[#FDFBF7] text-[#2A1F16] border-[#2A1F16]/30 hover:bg-[#F6EEDC]'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Platform Volume & Top Crops</span>
        </button>
      </div>

      {/* TAB 1: PENDING FARMER KYC */}
      {activeTab === 'kyc' && (
        <div className="space-y-4">
          {pendingFarmers.length === 0 ? (
            <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-12 text-center max-w-md mx-auto space-y-3 rounded-md shadow-hard">
              <CheckCircle2 className="w-12 h-12 text-[#3E6B2E] mx-auto" />
              <h3 className="font-display text-xl font-bold text-[#2A1F16]">All Farmer Accounts Verified!</h3>
              <p className="text-sm text-[#4E3C2D]">
                No pending KYC applications awaiting administrative verification review.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {pendingFarmers.map((farmer) => (
                <div
                  key={farmer._id}
                  className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-6 space-y-4 rounded-md shadow-hard flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-display font-bold text-xl text-[#2A1F16]">{farmer.name}</h3>
                      {farmer.username && (
                        <span className="text-xs text-[#2A1F16] font-mono font-bold px-2 py-0.5 rounded bg-[#F6EEDC] border border-[#2A1F16]">
                          @{farmer.username}
                        </span>
                      )}
                      <StatusBadge type="kyc" status={false} />
                    </div>

                    <p className="text-sm text-[#4E3C2D] font-medium">
                      📞 <strong>{farmer.phone}</strong> • 📍{' '}
                      {farmer.location?.village ? `${farmer.location.village}, ` : ''}
                      {farmer.location?.district || 'District'}, {farmer.location?.state || 'State'}
                    </p>

                    <div className="flex items-center gap-3 text-xs text-[#2A1F16] pt-1 flex-wrap font-semibold">
                      <span>Farm Size: <strong className="font-black text-[#2A1F16]">{farmer.farmerDetails?.farmSizeAcres || 5} Acres</strong></span>
                      <span>•</span>
                      <span>Method: <strong className="text-[#3E6B2E] font-black">{farmer.farmerDetails?.farmingType || 'Conventional'}</strong></span>
                      <span>•</span>
                      <span>Crops: <strong className="text-[#2A1F16]">{farmer.farmerDetails?.primaryCrops?.join(', ') || 'Various crops'}</strong></span>
                    </div>

                    {farmer.farmerDetails?.kycDocumentNote && (
                      <div className="p-3 bg-[#F6EEDC] rounded-md border border-[#2A1F16] text-xs text-[#2A1F16] font-medium mt-2">
                        📄 <strong>KYC Document Note:</strong> {farmer.farmerDetails.kycDocumentNote}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      disabled={processingId === farmer._id}
                      onClick={() => handleVerifyFarmer(farmer._id, true)}
                      className="btn-mandi-primary min-h-[44px] text-xs py-2 px-5 font-bold shadow-hard-sm"
                    >
                      {processingId === farmer._id ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[#2A1F16]" />
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#2A1F16]" />
                          <span>Approve & Verify Farmer</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FLAGGED DISTRESS-SALE ANOMALIES */}
      {activeTab === 'flagged' && (
        <div className="space-y-4">
          <div className="p-4 rounded-md bg-[#FAF3E8] border-2 border-[#2A1F16] text-xs text-[#2A1F16] space-y-1 shadow-hard-sm">
            <h4 className="font-display font-black text-[#2A1F16] flex items-center gap-1.5 text-sm">
              <Sparkles className="w-4 h-4 text-[#E9A319]" />
              <span>Fair-Price Outlier Monitoring Engine</span>
            </h4>
            <p className="text-[#4E3C2D] leading-relaxed font-medium">
              Our moving-average regression compares incoming listings against 180-day APMC district mandi prices. Listings priced &gt;30% below average are flagged to prevent exploitation and distress sales.
            </p>
          </div>

          {flaggedListings.length === 0 ? (
            <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-12 text-center max-w-md mx-auto space-y-3 rounded-md shadow-hard">
              <CheckCircle2 className="w-12 h-12 text-[#3E6B2E] mx-auto" />
              <h3 className="font-display text-xl font-bold text-[#2A1F16]">No Price Distress Outliers</h3>
              <p className="text-sm text-[#4E3C2D]">
                All active produce listings across India are priced within healthy fair-market corridors.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {flaggedListings.map((listing) => (
                <div
                  key={listing._id}
                  className="bg-[#FDFBF7] border-3 border-[#C23B22] p-6 space-y-4 rounded-md shadow-hard"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b-2 border-[#2A1F16]/15">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-display font-bold text-xl text-[#2A1F16]">{listing.crop}</h4>
                        <span className="text-sm text-[#3E6B2E] font-bold">({listing.variety || 'Standard'})</span>
                        <StatusBadge type="flag" status={true} />
                      </div>
                      <p className="text-xs text-[#7A6652] mt-1 font-mono font-medium">
                        Farmer: <strong className="text-[#2A1F16]">{listing.farmerId?.name || 'Verified Farmer'}</strong> • 📍{' '}
                        {listing.location?.district}, {listing.location?.state}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <div className="bg-[#F6EEDC] p-3 rounded-md border-2 border-[#2A1F16] text-center shadow-hard-sm">
                        <p className="text-[#7A6652] text-[10px] uppercase font-mono font-bold">Listed Price</p>
                        <p className="text-xl font-black text-[#C23B22] font-mono">₹{listing.pricePerKg}/kg</p>
                      </div>
                      <div className="bg-[#F6EEDC] p-3 rounded-md border-2 border-[#2A1F16] text-center shadow-hard-sm">
                        <p className="text-[#7A6652] text-[10px] uppercase font-mono font-bold">District Benchmark</p>
                        <p className="text-xl font-black text-[#3E6B2E] font-mono">
                          ₹{listing.districtBenchmarkPrice}/kg
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#C23B22] font-bold bg-[#F9E7E4] p-3 rounded-md border-2 border-[#C23B22]">
                    ⚠️ {listing.flagReason}
                  </p>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-[#4E3C2D] font-mono font-bold">
                      Available Stock Volume: <strong className="text-[#2A1F16]">{listing.quantityKg} kg</strong>
                    </span>
                    <button
                      disabled={processingId === listing._id}
                      onClick={() => handleUnflagListing(listing._id)}
                      className="btn-mandi-outline min-h-[40px] text-xs px-4 font-bold"
                    >
                      <span>Dismiss Flag (Verified Legitimate)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PLATFORM VOLUME & TOP CROPS */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-6 space-y-4 rounded-md shadow-hard">
            <h3 className="font-display font-bold text-xl text-[#2A1F16]">Top Traded Crops by Volume</h3>
            <div className="space-y-3">
              {stats?.topCrops?.map((c, i) => (
                <div
                  key={c.crop}
                  className="flex items-center justify-between p-3.5 rounded-md bg-[#F6EEDC] border-2 border-[#2A1F16] text-xs shadow-hard-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-[#E9A319] border-2 border-[#2A1F16] text-[#2A1F16] flex items-center justify-center font-black text-xs shadow-sm">
                      {i + 1}
                    </span>
                    <strong className="text-[#2A1F16] text-sm font-display font-bold">{c.crop}</strong>
                  </div>
                  <div className="text-right font-mono">
                    <p className="text-[#3E6B2E] font-black text-sm">{c.totalVolumeKg?.toLocaleString()} kg</p>
                    <p className="text-[11px] text-[#7A6652] font-semibold">{c.listingCount} listings</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-[#FDFBF7] border-3 border-[#2A1F16] p-6 space-y-4 rounded-md shadow-hard">
            <h3 className="font-display font-bold text-xl text-[#2A1F16]">Platform Trust & Growth KPIs</h3>
            <div className="space-y-4 text-xs">
              <div className="p-5 rounded-md bg-[#F6EEDC] border-2 border-[#2A1F16] space-y-1 shadow-hard-sm">
                <p className="text-[#7A6652] font-mono font-bold uppercase tracking-wider">Average Order Value (AOV)</p>
                <p className="font-display text-3xl font-black text-[#2A1F16]">
                  ₹{stats?.avgOrderValue?.toLocaleString('en-IN') || 0}
                </p>
                <p className="text-xs text-[#3E6B2E] font-bold">100% direct farmer gate payouts</p>
              </div>

              <div className="p-5 rounded-md bg-[#F6EEDC] border-2 border-[#2A1F16] space-y-1 shadow-hard-sm">
                <p className="text-[#7A6652] font-mono font-bold uppercase tracking-wider">Farmer KYC Accreditation Rate</p>
                <p className="font-display text-3xl font-black text-[#3E6B2E]">
                  {stats?.totalFarmers > 0
                    ? Math.round((stats.verifiedFarmers / stats.totalFarmers) * 100)
                    : 100}
                  %
                </p>
                <p className="text-xs text-[#4E3C2D] font-medium">Verified through land record validation</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
