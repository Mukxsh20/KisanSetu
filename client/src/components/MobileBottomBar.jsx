import { useAuth } from '../context/AuthContext';
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Store, BarChart3, ShoppingBasket } from 'lucide-react';
import { useMarket, useWords } from './Market';
import { useLanguage } from '../context/LanguageContext';

export default function MobileBottomBar() {
  const { t } = useLanguage(),
    w = useWords();
  const { user, isBuyer } = useAuth();
  const { cart } = useMarket();
  const { pathname, hash } = useLocation();
  if (pathname.startsWith('/listings/') || ['/checkout', '/basket'].includes(pathname)) return null;
  const current = pathname === '/' && hash === '#rates' ? '/#rates' : pathname;
  return (
    <nav aria-label="Mobile" className="bottom">
      {[
        ['/', Home, t.home],
        ['/listings', Store, t.marketplace],
        ['/#rates', BarChart3, t.rates],
      ].map(([url, Icon, title]) => (
        <Link
          key={url}
          className={current === url ? 'active' : ''}
          aria-current={current === url ? 'page' : undefined}
          to={url}
        >
          <Icon />
          {title}
        </Link>
      ))}
      {(!user || isBuyer) && (
        <Link to="/basket">
          <ShoppingBasket />
          {w('Basket', 'टोकरी', 'ਟੋਕਰੀ')}
          {cart.length ? ' (' + cart.length + ')' : ''}
        </Link>
      )}
    </nav>
  );
}
