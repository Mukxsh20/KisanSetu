import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Store, Sparkles, ShoppingBag, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

export default function MobileBottomBar() {
  const { isAuthenticated, user } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();

  const getDashboardLink = () => {
    if (!isAuthenticated) return '/login';
    if (user?.role === 'farmer') return '/farmer/dashboard';
    if (user?.role === 'admin') return '/admin/dashboard';
    return '/buyer/dashboard';
  };

  // Dynamic cart count state (stored or 0)
  const cartCount = (() => {
    try {
      const saved = localStorage.getItem('kisan_cart');
      return saved ? JSON.parse(saved).length : 0;
    } catch {
      return 0;
    }
  })();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#F6EEDC] border-t-2 border-[#2A1F16] shadow-hard-lg px-2 flex items-center justify-around select-none">
      
      {/* 1. Home */}
      <Link
        to="/"
        className={`min-h-[44px] min-w-[48px] flex-1 flex flex-col items-center justify-center rounded py-1 text-xs font-bold transition-all ${
          location.pathname === '/'
            ? 'text-[#2A1F16] bg-[#E9A319] border border-[#2A1F16]'
            : 'text-[#7A6652] hover:text-[#2A1F16]'
        }`}
      >
        <Home className="w-4 h-4 mb-0.5" />
        <span>Home</span>
      </Link>

      {/* 2. Market */}
      <Link
        to="/listings"
        className={`min-h-[44px] min-w-[48px] flex-1 flex flex-col items-center justify-center rounded py-1 text-xs font-bold transition-all ${
          location.pathname === '/listings'
            ? 'text-[#2A1F16] bg-[#E9A319] border border-[#2A1F16]'
            : 'text-[#7A6652] hover:text-[#2A1F16]'
        }`}
      >
        <Store className="w-4 h-4 mb-0.5" />
        <span>Market</span>
      </Link>

      {/* 3. Sell */}
      <Link
        to={user?.role === 'farmer' ? '/farmer/dashboard' : '/register'}
        className={`min-h-[44px] min-w-[48px] flex-1 flex flex-col items-center justify-center rounded py-1 text-xs font-bold transition-all ${
          location.pathname === '/register' || location.pathname === '/farmer/dashboard'
            ? 'text-[#2A1F16] bg-[#E9A319] border border-[#2A1F16]'
            : 'text-[#3E6B2E] hover:text-[#2A1F16]'
        }`}
      >
        <Sparkles className="w-4 h-4 mb-0.5" />
        <span>Sell</span>
      </Link>

      {/* 4. Cart (Visible ONLY when logged in as a consumer / buyer) */}
      {isAuthenticated && user?.role === 'buyer' && (
        <Link
          to="/buyer/dashboard"
          className="min-h-[44px] min-w-[48px] flex-1 flex flex-col items-center justify-center rounded py-1 text-xs font-bold text-[#7A6652] hover:text-[#2A1F16] relative transition-all"
        >
          <div className="relative">
            <ShoppingBag className="w-4 h-4 mb-0.5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2 w-3.5 h-3.5 rounded-full bg-[#C23B22] border border-[#2A1F16] text-[#FDFBF7] text-[9px] font-bold flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </Link>
      )}

      {/* 5. Account */}
      <Link
        to={getDashboardLink()}
        className={`min-h-[44px] min-w-[48px] flex-1 flex flex-col items-center justify-center rounded py-1 text-xs font-bold transition-all ${
          location.pathname.includes('dashboard') || location.pathname === '/login'
            ? 'text-[#2A1F16] bg-[#E9A319] border border-[#2A1F16]'
            : 'text-[#7A6652] hover:text-[#2A1F16]'
        }`}
      >
        <User className="w-4 h-4 mb-0.5" />
        <span>{isAuthenticated ? 'Account' : 'Sign in'}</span>
      </Link>

    </nav>
  );
}
