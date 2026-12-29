import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Store, MapPin, UserRound } from 'lucide-react';
import { dashboard } from './Navbar';
import { useMarket } from './Market';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
export default function MobileBottomBar() {
  const { user } = useAuth(),
    { t } = useLanguage(),
    { show, place } = useMarket(),
    { pathname } = useLocation();
  if (pathname.startsWith('/listings/') || ['/checkout', '/basket'].includes(pathname)) return null;
  return (
    <nav aria-label="Mobile" className="bottom">
      <NavLink to="/">
        <Home />
        {t.home}
      </NavLink>
      <NavLink to="/listings">
        <Store />
        {t.marketplace}
      </NavLink>
      <button onClick={() => show('location')}>
        <MapPin />
        {place}
      </button>
      <NavLink to={dashboard(user)}>
        <UserRound />
        {user ? t.dashboard : t.signIn}
      </NavLink>
    </nav>
  );
}
