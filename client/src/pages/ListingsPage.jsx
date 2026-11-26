import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Compass,
  Filter,
  Layers,
  Map,
  Grid,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Sparkles,
  Loader2,
  Tag,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { listingsApi } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import ListingCard from '../components/ListingCard';
import GeoMap from '../components/GeoMap';

const CATEGORIES = ['All', 'Vegetables', 'Grains', 'Fruits', 'Spices', 'Oilseeds'];

const SEASONS = ['All', 'Rabi (Winter)', 'Kharif (Monsoon)', 'Zaid (Summer)'];

const DISTRICT_PRESETS = [
  { name: 'All India (National Mandi)', coords: null },
  { name: 'Pune & Nashik (Maharashtra)', coords: [73.8567, 18.5204] },
  { name: 'Karnal & Kurukshetra (Haryana)', coords: [76.9848, 29.6857] },
  { name: 'Varanasi & Gorakhpur (UP)', coords: [82.9739, 25.3176] },
  { name: 'Shimla & Solan (Himachal)', coords: [77.1734, 31.1048] },
  { name: 'Wayanad & Idukki (Kerala)', coords: [76.132, 11.6854] },
];

export default function ListingsPage() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  // View mode
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'map' | 'split'
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Filter States
  const [searchQuery, setSearchQuery] = useState(searchParams.get('crop') || '');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(
    searchParams.get('crop') || ''
  );
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'All'
  );
  const [selectedSeason, setSelectedSeason] = useState('All');
  const [selectedDistrict, setSelectedDistrict] = useState('All');
  const [farmingType, setFarmingType] = useState('All');
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [onlyOrganic, setOnlyOrganic] = useState(false);
  const [priceSort, setPriceSort] = useState('newest');

  // Geo Proximity Filter States
  const [selectedGeoPreset, setSelectedGeoPreset] = useState(
    user?.location?.district ? `${user.location.district} (Maharashtra)` : 'All India (National Mandi)'
  );
  const [searchCoords, setSearchCoords] = useState(
    user?.location?.geo?.coordinates || null
  );
  const [maxDistanceKm, setMaxDistanceKm] = useState(150);

  // Debounce search query by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Sync with URL params
  useEffect(() => {
    const cropFromUrl = searchParams.get('crop') || '';
    const catFromUrl = searchParams.get('category') || 'All';
    setSearchQuery(cropFromUrl);
    setDebouncedSearchQuery(cropFromUrl);
    setSelectedCategory(catFromUrl);
  }, [searchParams]);

  // Fetch Listings
  const fetchListings = async (page = 1, currentSearch = debouncedSearchQuery) => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 12,
        sort: priceSort,
      };

      if (currentSearch.trim()) params.crop = currentSearch.trim();
      if (selectedCategory !== 'All') params.category = selectedCategory;
      if (selectedDistrict !== 'All') params.district = selectedDistrict;
      if (farmingType !== 'All') params.farmingType = farmingType;
      else if (onlyOrganic) params.farmingType = 'Organic';
      if (onlyVerified) params.onlyVerified = 'true';

      // Attach geo proximity query if selected
      if (searchCoords && searchCoords.length === 2) {
        params.near = `${searchCoords[0]},${searchCoords[1]}`;
        params.maxDistanceKm = maxDistanceKm;
      }

      const res = await listingsApi.getListings(params);
      if (res.data.success) {
        setListings(res.data.listings);
        setTotalPages(res.data.totalPages || 1);
        setTotalCount(res.data.totalCount || 0);
        setCurrentPage(res.data.currentPage || 1);
      }
    } catch (err) {
      console.error('Error fetching produce listings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings(1, debouncedSearchQuery);
  }, [
    debouncedSearchQuery,
    selectedCategory,
    selectedSeason,
    selectedDistrict,
    farmingType,
    onlyOrganic,
    onlyVerified,
    priceSort,
    searchCoords,
    maxDistanceKm,
  ]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setDebouncedSearchQuery(searchQuery);
    fetchListings(1, searchQuery);
  };

  const handleGeoPresetChange = (presetName) => {
    setSelectedGeoPreset(presetName);
    const found = DISTRICT_PRESETS.find((p) => p.name === presetName);
    if (found && found.coords) {
      setSearchCoords(found.coords);
    } else {
      setSearchCoords(null);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setDebouncedSearchQuery('');
    setSelectedCategory('All');
    setSelectedSeason('All');
    setSelectedDistrict('All');
    setFarmingType('All');
    setOnlyVerified(false);
    setOnlyOrganic(false);
    setPriceSort('newest');
    setSearchCoords(null);
    setSelectedGeoPreset('All India (National Mandi)');
    setMaxDistanceKm(150);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

      {/* 1. Header Banner */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-4 pb-4 border-b-2 border-soil/20">
        <div>
          <span className="stamp-paddy font-bold mb-1">
            Direct Agricultural Marketplace
          </span>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-black text-soil mt-1">
            {t.marketTitle}
          </h1>
          <p className="text-base text-soil-light mt-1 max-w-2xl">
            {t.marketSubtitle}
          </p>
        </div>

        {/* View Switcher (Grid | Map | Split) */}
        <div className="flex items-center gap-1.5 p-1 bg-kraft border-2 border-soil rounded-md shadow-hard-sm self-stretch md:self-auto justify-between">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${viewMode === 'grid'
                ? 'bg-soil text-chalk shadow-sm'
                : 'text-soil hover:bg-kraft-dark/40'
              }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Sack Tag Grid</span>
          </button>

          <button
            onClick={() => setViewMode('map')}
            className={`px-3 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${viewMode === 'map'
                ? 'bg-soil text-chalk shadow-sm'
                : 'text-soil hover:bg-kraft-dark/40'
              }`}
          >
            <Map className="w-3.5 h-3.5" />
            <span>Mandi Map</span>
          </button>

          <button
            onClick={() => setViewMode('split')}
            className={`hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-bold transition-all ${viewMode === 'split'
                ? 'bg-soil text-chalk shadow-sm'
                : 'text-soil hover:bg-kraft-dark/40'
              }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Split View</span>
          </button>

          <button
            onClick={() => setMobileFilterOpen(true)}
            className="md:hidden px-3 py-1.5 bg-turmeric text-soil font-bold text-xs rounded border border-soil flex items-center gap-1"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* 2. Sticky Search Bar with Big Magnifier */}
      <div className="sticky top-20 z-30 bg-paper/95 backdrop-blur-sm py-2">
        <form onSubmit={handleSearchSubmit} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="w-6 h-6 text-[#2A1F16] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" strokeWidth={2.5} />
            <input
              type="text"
              placeholder="Search by crop, variety, district or farmer (e.g. Tomato, Sharbati Wheat, Ramesh Patel)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full input-mandi input-with-icon-lg pr-4 py-3.5 text-base font-semibold shadow-hard"
            />
          </div>

          <button
            type="submit"
            className="btn-mandi-primary px-7 py-3 text-base font-black shrink-0 hidden sm:inline-flex"
          >
            Search
          </button>

          <button
            type="button"
            onClick={handleResetFilters}
            className="btn-mandi-outline px-4 py-3 text-sm shrink-0"
            title="Reset Filters"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden md:inline">Reset</span>
          </button>
        </form>
      </div>

      {/* 3. Main Body: Left Sidebar Crate Labels + Right Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">

        {/* LEFT SIDEBAR: CRATE LABELS (Desktop) */}
        <aside className="hidden md:block md:col-span-4 lg:col-span-3 space-y-6 bg-kraft border-2 border-soil rounded-md p-5 shadow-hard sticky top-40">

          <div className="flex items-center justify-between pb-3 border-b-2 border-soil/30">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-soil" />
              <h3 className="font-display font-black text-lg text-soil uppercase tracking-wide">
                {t.crateFilters}
              </h3>
            </div>
            <button
              onClick={handleResetFilters}
              className="text-xs font-bold text-chilli hover:underline"
            >
              Clear
            </button>
          </div>

          {/* Crate Label 1: Category */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-soil">
              Crop Category
            </label>
            <div className="flex flex-col gap-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-2 rounded text-left text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${selectedCategory === cat
                      ? 'bg-[#2A1F16] text-[#FDFBF7] shadow-sm font-black'
                      : 'bg-[#FDFBF7] text-[#2A1F16] hover:bg-[#EFE2CC] border border-[#2A1F16]/40'
                    }`}
                >
                  <span>{cat}</span>
                  {selectedCategory === cat && <span>✓</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Crate Label 2: Distance from Me ($geoNear) */}
          <div className="space-y-2 pt-2 border-t-2 border-soil/20">
            <label className="block text-xs font-bold uppercase tracking-wider text-soil flex items-center justify-between">
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-chilli" />
                <span>Mandi Hub Radius</span>
              </span>
              <span className="font-mono text-soil font-black">{maxDistanceKm} km</span>
            </label>

            <select
              value={selectedGeoPreset}
              onChange={(e) => handleGeoPresetChange(e.target.value)}
              className="w-full bg-chalk border-2 border-soil rounded p-2 text-xs font-bold text-soil"
            >
              {DISTRICT_PRESETS.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name}
                </option>
              ))}
            </select>

            <input
              type="range"
              min="10"
              max="300"
              step="10"
              disabled={!searchCoords}
              value={maxDistanceKm}
              onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
              className="w-full accent-soil cursor-pointer disabled:opacity-40"
            />
          </div>

          {/* Crate Label 3: Crop Season */}
          <div className="space-y-2 pt-2 border-t-2 border-soil/20">
            <label className="block text-xs font-bold uppercase tracking-wider text-soil">
              {t.season}
            </label>
            <select
              value={selectedSeason}
              onChange={(e) => setSelectedSeason(e.target.value)}
              className="w-full bg-chalk border-2 border-soil rounded p-2 text-xs font-bold text-soil"
            >
              {SEASONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Crate Label 4: Farming Method */}
          <div className="space-y-2 pt-2 border-t-2 border-soil/20">
            <label className="block text-xs font-bold uppercase tracking-wider text-soil">
              Farming Method
            </label>
            <select
              value={farmingType}
              onChange={(e) => setFarmingType(e.target.value)}
              className="w-full bg-chalk border-2 border-soil rounded p-2 text-xs font-bold text-soil"
            >
              <option value="All">All Farming Methods</option>
              <option value="Organic">Organic Certified</option>
              <option value="Natural">Natural (ZBNF)</option>
              <option value="Conventional">Conventional</option>
            </select>
          </div>

          {/* Crate Label 5: Checkboxes for Organic and Verified */}
          <div className="pt-2 border-t-2 border-soil/20 space-y-2">
            <label className="flex items-center gap-2 cursor-pointer bg-chalk p-2.5 rounded border border-soil/40">
              <input
                type="checkbox"
                checked={onlyVerified}
                onChange={(e) => setOnlyVerified(e.target.checked)}
                className="w-4 h-4 accent-soil rounded cursor-pointer"
              />
              <span className="text-xs font-bold text-soil flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-paddy" />
                <span>KYC Verified Farmers Only</span>
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer bg-chalk p-2.5 rounded border border-soil/40">
              <input
                type="checkbox"
                checked={onlyOrganic}
                onChange={(e) => setOnlyOrganic(e.target.checked)}
                className="w-4 h-4 accent-soil rounded cursor-pointer"
              />
              <span className="text-xs font-bold text-soil flex items-center gap-1">
                <span className="stamp-paddy text-[10px] py-0 px-1">Organic</span>
                <span>Certified Produce</span>
              </span>
            </label>
          </div>

        </aside>

        {/* RIGHT CONTENT AREA (Sack Tags Grid / Map / Split) */}
        <main className="md:col-span-8 lg:col-span-9 space-y-6">

          {/* Results Summary & Sort Header */}
          <div className="bg-chalk border-2 border-soil rounded-md p-4 shadow-hard-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-soil">
                <span className="font-mono text-base font-black text-soil">{totalCount}</span>{' '}
                {t.showingListings}
                {searchCoords && ` (within ${maxDistanceKm}km)`}
              </p>
            </div>

            {/* Sort Dropdown: Nearest, Freshest, Lowest Price */}
            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <label className="text-xs font-bold uppercase tracking-wider text-soil-muted whitespace-nowrap">
                {t.sortBy}:
              </label>
              <select
                value={priceSort}
                onChange={(e) => setPriceSort(e.target.value)}
                className="bg-paper border-2 border-soil rounded p-1.5 text-xs font-bold text-soil focus:outline-none"
              >
                <option value="newest">{t.freshest}</option>
                <option value="price_asc">{t.lowestPrice}</option>
                <option value="price_desc">{t.highestPrice}</option>
                {searchCoords && <option value="distance">{t.nearest}</option>}
              </select>
            </div>
          </div>

          {/* Produce Display Area */}
          {loading ? (
            /* Tag-shaped Skeleton Loaders */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div
                  key={i}
                  className="bg-[#EFE2CC] border-2 border-soil rounded-md p-4 shadow-hard h-96 animate-pulse flex flex-col justify-between"
                >
                  <div className="aspect-square w-full bg-kraft rounded border-2 border-soil/40 mb-3" />
                  <div className="h-4 bg-soil/20 rounded w-3/4 mb-2" />
                  <div className="h-3 bg-soil/15 rounded w-1/2 mb-4" />
                  <div className="h-10 bg-turmeric/40 rounded border-2 border-soil/20" />
                </div>
              ))}
            </div>
          ) : listings.length === 0 ? (
            /* Empty State with Mandi Crate Illustration */
            <div className="bg-chalk border-3 border-soil rounded-md p-12 text-center max-w-lg mx-auto space-y-4 shadow-hard-lg">
              <div className="w-16 h-16 rounded-full bg-kraft border-2 border-soil flex items-center justify-center text-soil mx-auto shadow-hard-sm">
                <Compass className="w-8 h-8" />
              </div>
              <h3 className="font-display font-black text-2xl text-soil">
                {t.noListingsFound}
              </h3>
              <p className="text-sm text-soil-light leading-relaxed">
                No active produce sack tags matched your current location radius or crop filter. Try widening your distance radius or switching categories.
              </p>
              <button onClick={handleResetFilters} className="btn-mandi-primary text-sm py-2.5 px-6">
                {t.resetFilters}
              </button>
            </div>
          ) : (
            <>
              {/* 1. GRID VIEW (3 cols desktop, 2 tablet, 1 mobile) */}
              {viewMode === 'grid' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {listings.map((listing, index) => (
                    <ListingCard key={listing._id} listing={listing} index={index} />
                  ))}
                </div>
              )}

              {/* 2. MAP VIEW */}
              {viewMode === 'map' && (
                <div className="h-[600px] w-full bg-paper border-2 border-soil rounded-md p-2 shadow-hard">
                  <GeoMap
                    listings={listings}
                    searchCoords={searchCoords}
                    maxDistanceKm={maxDistanceKm}
                  />
                </div>
              )}

              {/* 3. SPLIT VIEW */}
              {viewMode === 'split' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[750px] overflow-y-auto pr-2">
                    {listings.map((listing, index) => (
                      <ListingCard key={listing._id} listing={listing} index={index} />
                    ))}
                  </div>
                  <div className="lg:col-span-5 h-[750px] sticky top-40">
                    <GeoMap
                      listings={listings}
                      searchCoords={searchCoords}
                      maxDistanceKm={maxDistanceKm}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="pt-8 flex items-center justify-center gap-3">
              <button
                disabled={currentPage === 1}
                onClick={() => fetchListings(currentPage - 1)}
                className="btn-mandi-outline btn-mandi-sm disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                <span>Previous</span>
              </button>

              <span className="text-xs font-bold text-soil font-mono px-3 py-1 bg-kraft border border-soil rounded">
                Page {currentPage} of {totalPages}
              </span>

              <button
                disabled={currentPage === totalPages}
                onClick={() => fetchListings(currentPage + 1)}
                className="btn-mandi-outline btn-mandi-sm disabled:opacity-40"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4 ml-1" />
              </button>
            </div>
          )}

        </main>

      </div>

      {/* MOBILE FILTER DRAWER */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#2A1F16]/40 backdrop-blur-sm flex justify-end animate-in fade-in duration-150"
          onClick={() => setMobileFilterOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-kraft border-l-3 border-soil h-full p-6 overflow-y-auto space-y-6 shadow-hard-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b-2 border-soil/30">
              <h3 className="font-display font-black text-xl text-soil">
                {t.crateFilters}
              </h3>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 rounded bg-paper border border-soil text-soil"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Categories */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase text-soil">Category</label>
              <div className="grid grid-cols-2 gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                    }}
                    className={`p-2 rounded text-xs font-bold text-center cursor-pointer transition-all ${selectedCategory === cat
                        ? 'bg-[#2A1F16] text-[#FDFBF7] shadow-sm font-black'
                        : 'bg-[#FDFBF7] text-[#2A1F16] border border-[#2A1F16]/30 hover:bg-[#EFE2CC]'
                      }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Radius */}
            <div className="space-y-2 pt-2 border-t-2 border-soil/20">
              <label className="block text-xs font-bold uppercase text-soil">
                Distance Radius: {maxDistanceKm} km
              </label>
              <select
                value={selectedGeoPreset}
                onChange={(e) => handleGeoPresetChange(e.target.value)}
                className="w-full bg-chalk border-2 border-soil rounded p-2 text-xs font-bold text-soil"
              >
                {DISTRICT_PRESETS.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setMobileFilterOpen(false)}
              className="btn-mandi-primary w-full py-3 text-sm font-black mt-6"
            >
              Apply Mandi Filters
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
