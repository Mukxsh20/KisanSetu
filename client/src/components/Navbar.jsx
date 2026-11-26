import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { listingsApi } from '../api/client';
import {
  Sprout,
  Search,
  MapPin,
  Globe,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  ArrowRight,
  TrendingUp,
  Store,
  Sparkles,
  Check,
  User,
  LogOut,
} from 'lucide-react';

const popularSearches = [
  'Tomato',
  'Wheat',
  'Onion',
  'Rice',
  'Potato',
  'Mustard',
  'Chilli',
  'Apple',
];

const mandiHubs = [
  { name: 'Phagwara', state: 'Punjab', pin: '144401' },
  { name: 'Karnal', state: 'Haryana', pin: '132001' },
  { name: 'Pune (Saswad)', state: 'Maharashtra', pin: '412301' },
  { name: 'Nashik', state: 'Maharashtra', pin: '422001' },
  { name: 'Varanasi', state: 'Uttar Pradesh', pin: '221001' },
];

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  // Scroll state
  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState('');

  // Modals & Menus
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [locationPopoverOpen, setLocationPopoverOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  // Search Palette State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchInputRef = useRef(null);
  const triggerButtonRef = useRef(null);

  // Location State
  const [selectedLocation, setSelectedLocation] = useState(() => {
    return localStorage.getItem('kisan_location') || 'Phagwara';
  });
  const [pincodeInput, setPincodeInput] = useState('');

  // Cart Count state (stored in localStorage or 0 if empty/not logged in)
  const [cartCount, setCartCount] = useState(() => {
    try {
      const saved = localStorage.getItem('kisan_cart');
      return saved ? JSON.parse(saved).length : 0;
    } catch {
      return 0;
    }
  });

  // Scroll listener for sticky shrink and progress bar
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setIsScrolled(scrollY > 80);

      const totalHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        setScrollProgress((scrollY / totalHeight) * 100);
      }

      // Scroll spy for home page sections
      if (location.pathname === '/') {
        const ratesEl = document.getElementById('rates');
        const journeyEl = document.getElementById('price-journey');

        if (journeyEl) {
          const journeyRect = journeyEl.getBoundingClientRect();
          if (journeyRect.top <= 120 && journeyRect.bottom >= 120) {
            setActiveSection('how-it-works');
            return;
          }
        }

        if (ratesEl) {
          const ratesRect = ratesEl.getBoundingClientRect();
          if (ratesRect.top <= 120 && ratesRect.bottom >= 120) {
            setActiveSection('rates');
            return;
          }
        }

        if (scrollY < 300) {
          setActiveSection('');
        }
      } else {
        setActiveSection('');
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [location.pathname]);

  // Keyboard shortcut listener (Cmd+K, Ctrl+K, or / to open search)
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Don't trigger if user is actively typing in another input/textarea
      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const isInput =
        activeTag === 'input' ||
        activeTag === 'textarea' ||
        document.activeElement?.isContentEditable;

      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !isInput)) {
        e.preventDefault();
        setSearchModalOpen(true);
      }

      if (e.key === 'Escape') {
        setSearchModalOpen(false);
        setLocationPopoverOpen(false);
        setLanguageMenuOpen(false);
        setMobileDrawerOpen(false);
        setUserMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Autofocus search input when palette opens & restore focus on close
  useEffect(() => {
    if (searchModalOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else if (triggerButtonRef.current) {
      triggerButtonRef.current.focus();
    }
  }, [searchModalOpen]);

  // Debounced search query fetching live listings (250ms)
  useEffect(() => {
    if (!searchModalOpen || !searchQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await listingsApi.getListings({
          crop: searchQuery.trim(),
          limit: 6,
        });
        if (res.data?.success && Array.isArray(res.data?.listings)) {
          setSearchResults(res.data.listings);
        } else {
          setSearchResults([]);
        }
      } catch (err) {
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, searchModalOpen]);

  // Execute full search
  const executeSearch = (term) => {
    const query = (term || searchQuery).trim();
    setSearchModalOpen(false);
    setMobileDrawerOpen(false);
    if (query) {
      navigate(`/listings?crop=${encodeURIComponent(query)}`);
    } else {
      navigate('/listings');
    }
  };

  // Handle location select
  const handleSelectLocation = (locName) => {
    setSelectedLocation(locName);
    localStorage.setItem('kisan_location', locName);
    setLocationPopoverOpen(false);
  };

  // Scroll to section helper
  const scrollToAnchor = (anchorId) => {
    setMobileDrawerOpen(false);
    if (location.pathname !== '/') {
      navigate(`/#${anchorId}`);
      setTimeout(() => {
        const el = document.getElementById(anchorId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else {
      const el = document.getElementById(anchorId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  const getDashboardLink = () => {
    if (user?.role === 'farmer') return '/farmer/dashboard';
    if (user?.role === 'admin') return '/admin/dashboard';
    return '/buyer/dashboard';
  };

  return (
    <>
      {/* 1. Skip to Content Accessibility Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#E9A319] focus:text-[#2A1F16] focus:font-bold focus:border-2 focus:border-[#2A1F16] focus:rounded focus:shadow-hard"
      >
        Skip to main content
      </a>

      {/* 2. Top Header Bar */}
      <header
        className={`sticky top-0 z-40 w-full bg-[#F6EEDC] border-b-2 border-[#2A1F16] transition-all duration-200 select-none ${
          isScrolled ? 'h-[60px] shadow-hard-sm' : 'h-[72px]'
        }`}
      >
        <div className="w-full h-full px-3 sm:px-5 lg:px-8 flex items-center justify-between gap-2 lg:gap-3">
          
          {/* LEFT: Leaf Logo + KisanSetu Fraunces (Far Left) */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-[#E9A319] rounded-md p-1 min-h-[44px]"
              aria-label="KisanSetu Home"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-[#E9A319] border-2 border-[#2A1F16] shadow-hard-sm flex items-center justify-center text-[#2A1F16]">
                <Sprout className="w-5 h-5 sm:w-6 sm:h-6 text-[#2A1F16]" strokeWidth={2.5} />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display font-black text-xl sm:text-2xl lg:text-3xl tracking-tight text-[#2A1F16] whitespace-nowrap">
                  KisanSetu
                </span>
                <span className="hidden 2xl:inline-block text-xs font-bold text-[#7A6652] italic border-l-2 border-[#2A1F16]/20 pl-2 whitespace-nowrap">
                  The Digital Mandi
                </span>
              </div>
            </Link>
          </div>

          {/* CENTER: Exactly 4 Clean Navigation Links (Shown at xl: 1280px+) */}
          <nav className="hidden xl:flex items-center gap-1 2xl:gap-2 shrink-0">
            {/* 1. Marketplace */}
            <Link
              to="/listings"
              className={`h-10 px-3 flex items-center text-sm font-bold text-[#2A1F16] whitespace-nowrap rounded hover:bg-[#D9B98A]/30 transition-all border-b-3 ${
                location.pathname === '/listings'
                  ? 'border-[#E9A319] text-[#2A1F16] font-extrabold'
                  : 'border-transparent'
              }`}
              aria-current={location.pathname === '/listings' ? 'page' : undefined}
            >
              {t.marketplace || 'Marketplace'}
            </Link>

            {/* 2. Mandi Rates */}
            <button
              onClick={() => scrollToAnchor('rates')}
              className={`h-10 px-3 flex items-center text-sm font-bold text-[#2A1F16] whitespace-nowrap rounded hover:bg-[#D9B98A]/30 transition-all border-b-3 cursor-pointer ${
                activeSection === 'rates'
                  ? 'border-[#E9A319] font-extrabold'
                  : 'border-transparent'
              }`}
            >
              {t.rates || 'Mandi Rates'}
            </button>

            {/* 3. How it Works */}
            <button
              onClick={() => scrollToAnchor('price-journey')}
              className={`h-10 px-3 flex items-center text-sm font-bold text-[#2A1F16] whitespace-nowrap rounded hover:bg-[#D9B98A]/30 transition-all border-b-3 cursor-pointer ${
                activeSection === 'how-it-works'
                  ? 'border-[#E9A319] font-extrabold'
                  : 'border-transparent'
              }`}
            >
              {t.howItWorks || 'How it Works'}
            </button>

            {/* 4. Sell as a Farmer */}
            <Link
              to={user?.role === 'farmer' ? '/farmer/dashboard' : '/register'}
              className="h-10 px-3 flex items-center text-sm font-bold text-[#3E6B2E] whitespace-nowrap rounded hover:bg-[#E9F2E4] transition-all border-b-3 border-transparent"
            >
              🌾 {t.sellAsFarmer || 'Sell as a Farmer'}
            </Link>
          </nav>

          {/* RIGHT: In Exact Order (Search, Location, Language, Cart, Sign in) */}
          <div className="flex items-center gap-1.5 sm:gap-2 lg:gap-2.5 shrink-0">
            
            {/* 1. Search Field (Desktop: Input button on lg+, Icon on smaller) */}
            <button
              ref={triggerButtonRef}
              onClick={() => setSearchModalOpen(true)}
              className="hidden lg:flex w-40 xl:w-48 2xl:w-56 min-h-[44px] h-10 px-2.5 bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md shadow-hard-sm items-center justify-between text-xs sm:text-sm text-[#7A6652] hover:border-[#2A1F16] hover:bg-white transition-all cursor-pointer whitespace-nowrap"
              aria-label="Open search command palette"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Search className="w-4 h-4 text-[#2A1F16] shrink-0" />
                <span className="text-[#7A6652] truncate">Search crops…</span>
              </span>
              <kbd className="px-1.5 py-0.5 text-xs bg-[#F6EEDC] text-[#2A1F16] border border-[#2A1F16] rounded font-mono font-bold shrink-0">
                /
              </kbd>
            </button>

            {/* Search Icon for Tablets and Mobile */}
            <button
              onClick={() => setSearchModalOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md border-2 border-[#2A1F16] bg-[#FDFBF7] text-[#2A1F16] shadow-hard-sm cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* 2. Location Chip + Popover (Shown on md+) */}
            <div className="relative hidden md:block">
              <button
                onClick={() => setLocationPopoverOpen(!locationPopoverOpen)}
                className="min-h-[44px] h-10 px-2.5 bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md shadow-hard-sm flex items-center gap-1 text-xs sm:text-sm font-bold text-[#2A1F16] hover:bg-[#D9B98A]/20 transition-all cursor-pointer whitespace-nowrap"
                aria-expanded={locationPopoverOpen}
                aria-label="Select mandi location"
              >
                <MapPin className="w-3.5 h-3.5 text-[#C23B22] shrink-0" />
                <span className="max-w-[70px] truncate">{selectedLocation}</span>
                <ChevronDown className="w-3 h-3 text-[#7A6652] shrink-0" />
              </button>

              {/* Location Popover */}
              {locationPopoverOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md shadow-hard-lg p-3 z-50 animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between pb-2 border-b border-[#2A1F16]/20 mb-2">
                    <span className="font-display font-bold text-sm text-[#2A1F16]">
                      📍 Select Mandi Hub
                    </span>
                    <button
                      onClick={() => setLocationPopoverOpen(false)}
                      className="text-[#7A6652] hover:text-[#2A1F16]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-1 mb-3">
                    {mandiHubs.map((hub) => (
                      <button
                        key={hub.name}
                        onClick={() => handleSelectLocation(hub.name)}
                        className={`w-full px-2.5 py-1.5 text-left text-xs font-semibold rounded flex items-center justify-between transition-colors ${
                          selectedLocation === hub.name
                            ? 'bg-[#E9A319] text-[#2A1F16] font-bold'
                            : 'hover:bg-[#D9B98A]/30 text-[#2A1F16]'
                        }`}
                      >
                        <span>
                          {hub.name} ({hub.state})
                        </span>
                        {selectedLocation === hub.name && <Check className="w-3.5 h-3.5" />}
                      </button>
                    ))}
                  </div>

                  {/* Pincode Input */}
                  <div className="pt-2 border-t border-[#2A1F16]/20">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (pincodeInput.trim()) {
                          handleSelectLocation(`Pin: ${pincodeInput.trim()}`);
                          setPincodeInput('');
                        }
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        type="text"
                        value={pincodeInput}
                        onChange={(e) => setPincodeInput(e.target.value)}
                        placeholder="Enter 6-digit Pincode"
                        maxLength={6}
                        className="w-full input-mandi text-xs py-1 px-2 min-h-[36px]"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1 bg-[#2A1F16] text-[#FDFBF7] text-xs font-bold rounded border border-[#2A1F16]"
                      >
                        Set
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Compact Language Dropdown */}
            <div className="relative">
              <button
                onClick={() => setLanguageMenuOpen(!languageMenuOpen)}
                className="min-h-[44px] h-10 px-2 sm:px-2.5 bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md shadow-hard-sm flex items-center gap-1 text-xs sm:text-sm font-bold text-[#2A1F16] hover:bg-[#D9B98A]/20 transition-all cursor-pointer whitespace-nowrap"
                aria-label="Switch Language"
                aria-expanded={languageMenuOpen}
              >
                <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#2A1F16]" />
                <span className="uppercase font-extrabold">{lang}</span>
                <ChevronDown className="w-3 h-3 text-[#7A6652]" />
              </button>

              {languageMenuOpen && (
                <div className="absolute right-0 mt-2 w-36 bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md shadow-hard-lg py-1.5 z-50">
                  <button
                    onClick={() => {
                      setLang('en');
                      setLanguageMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between font-bold ${
                      lang === 'en' ? 'bg-[#E9A319] text-[#2A1F16]' : 'hover:bg-[#D9B98A]/30 text-[#2A1F16]'
                    }`}
                  >
                    <span>English</span>
                    {lang === 'en' && <Check className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => {
                      setLang('hi');
                      setLanguageMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between font-bold ${
                      lang === 'hi' ? 'bg-[#E9A319] text-[#2A1F16]' : 'hover:bg-[#D9B98A]/30 text-[#2A1F16]'
                    }`}
                  >
                    <span>हिंदी</span>
                    {lang === 'hi' && <Check className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={() => {
                      setLang('pa');
                      setLanguageMenuOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between font-bold ${
                      lang === 'pa' ? 'bg-[#E9A319] text-[#2A1F16]' : 'hover:bg-[#D9B98A]/30 text-[#2A1F16]'
                    }`}
                  >
                    <span>ਪੰਜਾਬੀ</span>
                    {lang === 'pa' && <Check className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </div>

            {/* 4. Cart Icon with Count Badge (Visible ONLY for logged-in consumers / buyers) */}
            {isAuthenticated && user?.role === 'buyer' && (
              <Link
                to="/buyer/dashboard"
                className="min-w-[44px] min-h-[44px] h-10 px-2 sm:px-2.5 bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md shadow-hard-sm flex items-center justify-center text-[#2A1F16] relative hover:bg-[#D9B98A]/20 transition-all cursor-pointer"
                aria-label={cartCount > 0 ? `Cart with ${cartCount} items` : 'Buyer Orders & Cart'}
                title={cartCount > 0 ? `Cart (${cartCount})` : 'Buyer Orders & Cart'}
              >
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-[#2A1F16]" />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#C23B22] border-2 border-[#2A1F16] text-[#FDFBF7] font-bold text-[10px] sm:text-[11px] flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </Link>
            )}

            {/* 5. Sign In / User Profile Button */}
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="min-h-[44px] h-10 px-2.5 sm:px-3 bg-[#D9B98A] border-2 border-[#2A1F16] rounded-md shadow-hard-sm flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#2A1F16] hover:bg-[#BA9863] transition-all cursor-pointer"
                >
                  <span className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2A1F16] text-[#FDFBF7] flex items-center justify-center text-[10px] sm:text-xs font-black">
                    {user?.name?.[0] || 'U'}
                  </span>
                  <span className="hidden sm:inline-block max-w-[80px] truncate">
                    {user?.name?.split(' ')[0]}
                  </span>
                  <ChevronDown className="w-3 h-3 text-[#2A1F16]" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md shadow-hard-lg py-2 z-50">
                    <div className="px-3 py-1.5 border-b border-[#2A1F16]/20">
                      <p className="text-xs text-[#7A6652] font-semibold">Signed in as</p>
                      <p className="text-sm font-bold text-[#2A1F16] truncate">{user?.name}</p>
                      <span className="stamp-soil text-[10px] mt-1 inline-block capitalize">
                        {user?.role}
                      </span>
                    </div>

                    <Link
                      to={getDashboardLink()}
                      onClick={() => setUserMenuOpen(false)}
                      className="px-3 py-2 text-sm font-bold text-[#2A1F16] hover:bg-[#D9B98A]/30 flex items-center gap-2"
                    >
                      <User className="w-4 h-4 text-[#2A1F16]" />
                      <span>Dashboard</span>
                    </Link>

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                        navigate('/');
                      }}
                      className="w-full px-3 py-2 text-left text-sm font-bold text-[#C23B22] hover:bg-[#F9E7E4] flex items-center gap-2 border-t border-[#2A1F16]/20"
                    >
                      <LogOut className="w-4 h-4 text-[#C23B22]" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="btn-mandi-primary min-h-[44px] h-10 px-3 sm:px-4 text-xs sm:text-sm font-bold whitespace-nowrap flex items-center gap-1 shrink-0"
              >
                <span>Sign in</span>
              </Link>
            )}

            {/* Mobile Drawer Hamburger (< 1024px) */}
            <button
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md border-2 border-[#2A1F16] bg-[#FDFBF7] text-[#2A1F16] shadow-hard-sm cursor-pointer ml-1"
              aria-label="Open mobile menu drawer"
            >
              <Menu className="w-6 h-6" />
            </button>

          </div>
        </div>

        {/* Scroll Progress Line (4px soil bar) */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-transparent">
          <div
            className="h-full bg-[#E9A319] transition-all duration-100"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </header>

      {/* 3. BUG 2: SEARCH COMMAND-PALETTE MODAL */}
      {searchModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#2A1F16]/40 flex items-start justify-center p-4 pt-20 animate-in fade-in duration-150"
          onClick={() => setSearchModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-[#F6EEDC] border-2 border-[#2A1F16] rounded-md shadow-[6px_6px_0_#2A1F16] overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header & 56px Search Input */}
            <div className="relative border-b-2 border-[#2A1F16] bg-[#FDFBF7]">
              <Search className="w-5 h-5 text-[#2A1F16] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    executeSearch(searchQuery);
                  }
                }}
                placeholder="Search fresh crops, farmers, mandi hubs, or varieties..."
                className="w-full h-14 min-h-[56px] input-with-icon pr-12 text-base sm:text-lg text-[#2A1F16] font-medium bg-transparent outline-none"
              />
              
              {/* Close Button Inside Panel Top Right */}
              <button
                onClick={() => setSearchModalOpen(false)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded border border-[#2A1F16] bg-[#F6EEDC] hover:bg-[#D9B98A] flex items-center justify-center text-[#2A1F16] cursor-pointer"
                aria-label="Close search modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Popular Crops Tag Chips */}
            <div className="p-4 bg-[#F6EEDC] border-b border-[#2A1F16]/20">
              <span className="text-xs font-bold text-[#7A6652] uppercase tracking-wider block mb-2">
                Popular Mandi Crops:
              </span>
              <div className="flex flex-wrap gap-2">
                {popularSearches.map((crop) => (
                  <button
                    key={crop}
                    onClick={() => executeSearch(crop)}
                    className="px-3 py-1 bg-[#FDFBF7] hover:bg-[#E9A319] hover:text-[#2A1F16] text-[#2A1F16] text-xs font-bold rounded border border-[#2A1F16] shadow-sm transition-all cursor-pointer"
                  >
                    🌾 {crop}
                  </button>
                ))}
              </div>
            </div>

            {/* Live Debounced Search Results (Top 6) */}
            <div className="p-4 max-h-80 overflow-y-auto bg-[#FDFBF7]">
              {isSearching ? (
                <div className="py-8 text-center text-[#7A6652] space-y-2">
                  <div className="w-6 h-6 border-2 border-[#E9A319] border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-sm font-semibold">Searching active mandi listings...</p>
                </div>
              ) : searchResults.length > 0 ? (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-[#7A6652] uppercase tracking-wider block">
                    Matching Mandi Produce:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {searchResults.map((listing) => (
                      <div
                        key={listing._id}
                        onClick={() => {
                          setSearchModalOpen(false);
                          navigate(`/listings/${listing._id}`);
                        }}
                        className="p-2.5 bg-[#F6EEDC] hover:bg-[#D9B98A]/40 border-2 border-[#2A1F16] rounded-md cursor-pointer transition-all flex items-center gap-3 shadow-sm hover:translate-x-1"
                      >
                        <img
                          src={
                            listing.images?.[0] ||
                            'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?w=150&auto=format&fit=crop&q=80'
                          }
                          alt={listing.crop}
                          className="w-12 h-12 rounded object-cover border border-[#2A1F16] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <h4 className="font-display font-bold text-sm text-[#2A1F16] truncate">
                            {listing.crop} {listing.variety && `(${listing.variety})`}
                          </h4>
                          <p className="text-xs text-[#7A6652] truncate">
                            👨‍🌾 {listing.farmerId?.name || 'Verified Farmer'} • {listing.location?.village || 'Mandi'}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono font-black text-sm text-[#2A1F16]">
                              ₹{listing.pricePerKg}/kg
                            </span>
                            {listing.districtBenchmarkPrice && (
                              <span className="font-mono text-xs line-through text-[#7A6652]">
                                ₹{listing.districtBenchmarkPrice}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => executeSearch(searchQuery)}
                    className="w-full mt-3 py-2.5 bg-[#E9A319] text-[#2A1F16] font-bold text-sm rounded border-2 border-[#2A1F16] shadow-hard-sm flex items-center justify-center gap-2 hover:bg-[#D49110] transition-all"
                  >
                    <span>See All Results for "{searchQuery}"</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : searchQuery.trim() ? (
                <div className="py-8 text-center space-y-2">
                  <p className="font-display font-bold text-base text-[#2A1F16]">
                    No produce found for "{searchQuery}"
                  </p>
                  <p className="text-xs text-[#7A6652]">
                    Try searching for crops like Tomato, Wheat, Onion, Rice or browse all listings.
                  </p>
                  <button
                    onClick={() => executeSearch('')}
                    className="btn-mandi-secondary btn-mandi-sm text-xs mt-2"
                  >
                    View All Mandi Listings
                  </button>
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-[#7A6652]">
                  Type any crop name or farmer village to see live farm-gate prices.
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-[#FAF3E8] border-t border-[#2A1F16]/20 flex items-center justify-between text-xs text-[#7A6652]">
              <span>Press <kbd className="px-1 bg-white border border-[#2A1F16] rounded font-mono font-bold">Esc</kbd> to close</span>
              <span>Press <kbd className="px-1 bg-white border border-[#2A1F16] rounded font-mono font-bold">Enter</kbd> to search</span>
            </div>
          </div>
        </div>
      )}

      {/* 4. MOBILE DRAWER (< 1024px) */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#2A1F16]/40 flex justify-end animate-in fade-in duration-150"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-80 max-w-full bg-[#F6EEDC] h-full border-l-2 border-[#2A1F16] p-5 flex flex-col justify-between overflow-y-auto shadow-hard-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-3 border-b-2 border-[#2A1F16]/20">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded bg-[#E9A319] border-2 border-[#2A1F16] flex items-center justify-center">
                    <Sprout className="w-5 h-5 text-[#2A1F16]" />
                  </div>
                  <span className="font-display font-black text-xl text-[#2A1F16]">
                    KisanSetu
                  </span>
                </div>
                <button
                  onClick={() => setMobileDrawerOpen(false)}
                  className="w-8 h-8 rounded border border-[#2A1F16] bg-[#FDFBF7] flex items-center justify-center text-[#2A1F16]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Navigation Links */}
              <nav className="space-y-2">
                <Link
                  to="/listings"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border-2 border-[#2A1F16] bg-[#FDFBF7] font-bold text-base text-[#2A1F16] flex items-center gap-2 shadow-hard-sm"
                >
                  <Store className="w-5 h-5 text-[#E9A319]" />
                  <span>{t.marketplace || 'Marketplace'}</span>
                </Link>

                <button
                  onClick={() => scrollToAnchor('rates')}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border-2 border-[#2A1F16] bg-[#FDFBF7] font-bold text-base text-[#2A1F16] flex items-center gap-2 shadow-hard-sm cursor-pointer"
                >
                  <TrendingUp className="w-5 h-5 text-[#C23B22]" />
                  <span>{t.rates || 'Mandi Rates'}</span>
                </button>

                <button
                  onClick={() => scrollToAnchor('price-journey')}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border-2 border-[#2A1F16] bg-[#FDFBF7] font-bold text-base text-[#2A1F16] flex items-center gap-2 shadow-hard-sm cursor-pointer"
                >
                  <Sparkles className="w-5 h-5 text-[#3E6B2E]" />
                  <span>{t.howItWorks || 'How it Works'}</span>
                </button>

                <Link
                  to={user?.role === 'farmer' ? '/farmer/dashboard' : '/register'}
                  onClick={() => setMobileDrawerOpen(false)}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-md border-2 border-[#2A1F16] bg-[#E9F2E4] font-bold text-base text-[#3E6B2E] flex items-center gap-2 shadow-hard-sm"
                >
                  <span>🌾 {t.sellAsFarmer || 'Sell as a Farmer'}</span>
                </Link>
              </nav>

              {/* Location & Language in Drawer */}
              <div className="space-y-3 pt-3 border-t-2 border-[#2A1F16]/20">
                <div>
                  <span className="text-xs font-bold text-[#7A6652] uppercase block mb-1">
                    Mandi Region
                  </span>
                  <div className="p-2.5 bg-[#FDFBF7] border-2 border-[#2A1F16] rounded-md flex items-center justify-between text-sm font-bold text-[#2A1F16]">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#C23B22]" />
                      <span>{selectedLocation}</span>
                    </span>
                    <span className="text-xs text-[#7A6652]">Default</span>
                  </div>
                </div>

                <div>
                  <span className="text-xs font-bold text-[#7A6652] uppercase block mb-1">
                    Language / भाषा
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['en', 'hi', 'pa'].map((l) => (
                      <button
                        key={l}
                        onClick={() => setLang(l)}
                        className={`py-2 rounded font-bold text-xs border border-[#2A1F16] ${
                          lang === l
                            ? 'bg-[#E9A319] text-[#2A1F16]'
                            : 'bg-[#FDFBF7] text-[#2A1F16]'
                        }`}
                      >
                        {l === 'en' ? 'English' : l === 'hi' ? 'हिंदी' : 'ਪੰਜਾਬੀ'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Bottom Sign in */}
            <div className="pt-4 border-t-2 border-[#2A1F16]/20">
              {isAuthenticated ? (
                <div className="space-y-2">
                  <Link
                    to={getDashboardLink()}
                    onClick={() => setMobileDrawerOpen(false)}
                    className="w-full btn-mandi-primary py-2.5 text-center font-bold text-sm block"
                  >
                    Open Dashboard ({user?.name})
                  </Link>
                  <button
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      logout();
                      navigate('/');
                    }}
                    className="w-full btn-mandi-outline py-2 text-center font-bold text-xs block text-[#C23B22]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="w-full btn-mandi-primary py-3 text-center font-bold text-base block"
                >
                  Sign In to Mandi
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
