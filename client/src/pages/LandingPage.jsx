import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Sprout,
  Store,
  ArrowRight,
  ChevronRight,
  Search,
  ShieldCheck,
  Scale,
  Truck,
  TrendingUp,
} from 'lucide-react';
import { listingsApi } from '../api/client';
import ListingCard from '../components/ListingCard';
import RateBoard from '../components/RateBoard';
import PriceJourney from '../components/PriceJourney';
import FarmersSection from '../components/FarmersSection';
import { useLanguage } from '../context/LanguageContext';

const categories = ['All', 'Vegetables', 'Fruits', 'Grains', 'Spices', 'Oilseeds'];

export default function LandingPage() {
  const location = useLocation();
  const { t } = useLanguage();
  const [featuredListings, setFeaturedListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchFeatured();
  }, [selectedCategory]);

  // Handle hash scrolling on page load and hash changes
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => {
          const navHeight = 85;
          const elementPosition = el.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - navHeight;
          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth',
          });
        }, 150);
      }
    }
  }, [location.hash, location.pathname]);

  const fetchFeatured = async () => {
    try {
      setLoading(true);
      const params = { limit: 12 };
      if (selectedCategory !== 'All') {
        params.category = selectedCategory;
      }
      const res = await listingsApi.getListings(params);
      if (res.data.success) {
        setFeaturedListings(res.data.listings);
      }
    } catch (err) {
      console.error('Error loading featured produce:', err);
    } finally {
      setLoading(false);
    }
  };

  const filteredListings = featuredListings.filter((item) => {
    const matchesSearch =
      !searchQuery ||
      item.crop?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.variety?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.farmerId?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.farmerId?.location?.state?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.category?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="space-y-24 sm:space-y-28 py-8 sm:py-12">
      
      {/* 1. HERO SECTION (Two-Column Layout: Headline + Rate Board) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          
          {/* Left Column: Headline, Copy, Action Buttons */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <span className="stamp-paddy font-bold mb-3 inline-flex items-center gap-1">
                <Sprout className="w-4 h-4 text-paddy inline mr-1" />
                The Digital Mandi of India
              </span>
              
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black text-soil leading-[1.12] tracking-tight mt-2">
                {t.heroTitle}
              </h1>
            </div>

            <p className="text-base sm:text-lg text-soil-light leading-relaxed max-w-xl">
              {t.heroSubtitle}
            </p>

            {/* Action Buttons: 1 Turmeric Primary Button + 1 Text Link */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Link
                to="/listings"
                className="btn-mandi-primary px-8 py-3.5 text-base font-black flex items-center justify-center gap-2"
              >
                <Store className="w-5 h-5 text-soil" />
                <span>{t.browseProduce}</span>
                <ArrowRight className="w-4 h-4 text-soil ml-1" />
              </Link>

              <Link
                to="/register"
                className="inline-flex items-center justify-center px-4 py-3 text-base font-bold text-soil hover:text-turmeric-dark hover:underline transition-colors"
              >
                <span>{t.sellAsFarmer}</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Hand-Painted Rate Board */}
          <div className="lg:col-span-6">
            <RateBoard />
          </div>

        </div>
      </section>

      {/* 2. PRICE JOURNEY SECTION (Problem vs Solution Visualized) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <PriceJourney />
      </div>

      {/* 3. TRENDING PRODUCE SACK TAGS GRID */}
      <section id="marketplace" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-28 space-y-8">
        
        {/* Section Header with Category Pills */}
        <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 pb-2 border-b-2 border-soil/20">
          <div>
            <span className="stamp-soil font-bold mb-1">
              Fresh from Mandi Hubs
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-black text-soil mt-1">
              Fresh Harvest Sack Tags
            </h2>
            <p className="text-base text-soil-muted mt-1">
              Order produce direct from verified farm clusters across Maharashtra, Punjab, Haryana & Kerala.
            </p>
          </div>

          <Link
            to="/listings"
            className="btn-mandi-secondary btn-mandi-sm text-xs flex items-center gap-1.5 shrink-0"
          >
            <span>View All Marketplace Tags</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Crate Filter Tabs & Search Row (48px height, 16px text, 32px spacing above and below) */}
        <div className="my-8 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          
          {/* Mobile search input appears on top on mobile, on right on desktop */}
          <div className="order-1 md:order-2 relative w-full md:w-80">
            <Search className="w-5 h-5 text-[#2A1F16] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by crop or farmer..."
              className="w-full h-12 min-h-[48px] input-mandi input-with-icon pr-4 text-base bg-[#FDFBF7]"
            />
          </div>

          {/* Category Tabs (High Contrast Active and Inactive states) */}
          <div className="order-2 md:order-1 flex items-center gap-2.5 overflow-x-auto pb-2 md:pb-0 scrollbar-none">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-12 min-h-[48px] px-5 rounded-md font-bold text-base whitespace-nowrap transition-all border-2 border-[#2A1F16] flex items-center justify-center cursor-pointer select-none ${
                    isSelected
                      ? 'bg-[#2A1F16] text-[#FDFBF7] shadow-hard-sm font-black'
                      : 'bg-[#FDFBF7] text-[#2A1F16] hover:bg-[#EFE2CC]'
                  }`}
                >
                  {isSelected && (
                    <span className="w-2 h-2 rounded-full bg-[#E9A319] mr-2 inline-block shrink-0" />
                  )}
                  <span>{cat}</span>
                </button>
              );
            })}
          </div>

        </div>

        {/* Produce Grid of Sack Tags */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-kraft-light border-2 border-soil rounded-md h-96 animate-pulse p-4 shadow-hard" />
            ))}
          </div>
        ) : filteredListings.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredListings.map((listing, index) => (
              <ListingCard key={listing._id} listing={listing} index={index} />
            ))}
          </div>
        ) : (
          <div className="bg-chalk border-2 border-soil rounded-md p-10 text-center space-y-3 shadow-hard">
            <p className="font-display font-bold text-lg text-soil">
              No produce sack tags found for this filter
            </p>
            <p className="text-xs text-soil-muted">
              Try switching crop categories or clear your search query.
            </p>
            <button
              onClick={() => {
                setSelectedCategory('All');
                setSearchQuery('');
              }}
              className="btn-mandi-primary btn-mandi-sm text-xs"
            >
              Reset Filters
            </button>
          </div>
        )}

      </section>

      {/* 4. MEET THE FARMERS SECTION */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <FarmersSection />
      </div>

      {/* 5. FOR FARMERS & FOR CONSUMERS SECTIONS (Varied Asymmetric Rhythm) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        
      {/* 5. SIDE-BY-SIDE EQUAL HEIGHT CTA PANELS (For Farmers & For Consumers) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          
          {/* FOR FARMERS PANEL */}
          <section id="for-farmers" className="scroll-mt-28 bg-[#FAF2E1] border-3 border-soil rounded-md p-6 sm:p-8 shadow-hard-lg flex flex-col justify-between">
            <div className="space-y-4">
              <span className="stamp-paddy font-bold inline-flex items-center gap-1">
                <Sprout className="w-4 h-4 text-paddy" />
                <span>For Farmers & Cooperatives</span>
              </span>

              <h3 className="font-display text-2xl sm:text-3xl font-black text-soil leading-tight">
                Sell Direct. Set Your Own Rates. Keep 100% of Harvest Value.
              </h3>

              <p className="text-base text-soil-light leading-relaxed">
                List your produce from your phone in 2 minutes. Receive official APMC benchmark guidance so you never undersell in distress. Connect directly with household consumers, restaurants, and bulk buyers without broker deductions.
              </p>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 bg-chalk border-2 border-soil rounded shadow-hard-sm text-center">
                  <TrendingUp className="w-5 h-5 text-paddy mx-auto mb-1" />
                  <p className="font-display font-bold text-sm text-soil">+35% Income</p>
                  <p className="text-xs text-soil-muted mt-0.5">0% broker cuts</p>
                </div>
                <div className="p-3 bg-chalk border-2 border-soil rounded shadow-hard-sm text-center">
                  <ShieldCheck className="w-5 h-5 text-chilli mx-auto mb-1" />
                  <p className="font-display font-bold text-sm text-soil">Price Guard</p>
                  <p className="text-xs text-soil-muted mt-0.5">Anti-distress</p>
                </div>
                <div className="p-3 bg-chalk border-2 border-soil rounded shadow-hard-sm text-center">
                  <Truck className="w-5 h-5 text-turmeric-dark mx-auto mb-1" />
                  <p className="font-display font-bold text-sm text-soil">Farm Pickup</p>
                  <p className="text-xs text-soil-muted mt-0.5">Gate collection</p>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t-2 border-soil/20">
              <Link
                to="/register"
                className="btn-mandi-primary w-full min-h-[48px] h-12 text-base font-bold flex items-center justify-center gap-2"
              >
                <span>🌾 Join as a Farmer — Free</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <p className="text-xs text-soil-muted mt-2 text-center font-medium">
                Free registration • Fast Aadhaar / KYC verification
              </p>
            </div>
          </section>

          {/* FOR CONSUMERS PANEL */}
          <section id="for-consumers" className="scroll-mt-28 bg-[#F0E5D3] border-3 border-soil rounded-md p-6 sm:p-8 shadow-hard-lg flex flex-col justify-between">
            <div className="space-y-4">
              <span className="stamp-soil font-bold inline-flex items-center gap-1">
                <span>For Households & Retailers</span>
              </span>

              <h3 className="font-display text-2xl sm:text-3xl font-black text-soil leading-tight">
                Farm-Fresh Nutrition. Honest Mandi Prices. 100% Traceable.
              </h3>

              <p className="text-base text-soil-light leading-relaxed">
                Taste produce harvested fresh on order from verified local growers. Cut out days of transit spoilage and skip supermarket markups while supporting real Indian farming families.
              </p>

              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="p-3 bg-chalk border-2 border-soil rounded shadow-hard-sm text-center">
                  <Truck className="w-5 h-5 text-paddy mx-auto mb-1" />
                  <p className="font-display font-bold text-sm text-soil">24–48h Fresh</p>
                  <p className="text-xs text-soil-muted mt-0.5">Direct pluck</p>
                </div>
                <div className="p-3 bg-chalk border-2 border-soil rounded shadow-hard-sm text-center">
                  <Scale className="w-5 h-5 text-turmeric-dark mx-auto mb-1" />
                  <p className="font-display font-bold text-sm text-soil">20% Savings</p>
                  <p className="text-xs text-soil-muted mt-0.5">Fair farm rate</p>
                </div>
                <div className="p-3 bg-chalk border-2 border-soil rounded shadow-hard-sm text-center">
                  <ShieldCheck className="w-5 h-5 text-paddy mx-auto mb-1" />
                  <p className="font-display font-bold text-sm text-soil">100% Traceable</p>
                  <p className="text-xs text-soil-muted mt-0.5">Meet growers</p>
                </div>
              </div>
            </div>

            <div className="pt-6 mt-6 border-t-2 border-soil/20">
              <Link
                to="/listings"
                className="btn-mandi-secondary w-full min-h-[48px] h-12 text-base font-bold flex items-center justify-center gap-2"
              >
                <span>🛒 Explore Produce Marketplace</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <p className="text-xs text-soil-muted mt-2 text-center font-medium">
                Doorstep delivery • Direct from local farm clusters
              </p>
            </div>
          </section>

        </div>
      </div>

      </div>

    </div>
  );
}
