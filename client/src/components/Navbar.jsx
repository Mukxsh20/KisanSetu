import React, { useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { Sprout, ShoppingBasket, Globe2, UserRound, ChevronDown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMarket, Dialog } from './Market';

export const dashboard = (user) =>
  user ? '/' + (user.role === 'consumer' ? 'buyer' : user.role) + '/dashboard' : '/login';
export const Logo = () => (
  <Link className="brand" to="/">
    <Sprout strokeWidth={2.3} />
    KisanSetu
  </Link>
);
export default function Navbar() {
  const { user, logout } = useAuth(),
    { lang, setLang, t } = useLanguage(),
    { cart, drops } = useMarket(),
    { pathname, hash } = useLocation();
  const onDashboard = user && pathname === dashboard(user);
  const navigate = useNavigate(),
    [menu, set] = useState(false);
  return (
    <>
      <a className="skip" href="#main-content">
        Skip to content
      </a>
      <header className="top">
        <div className="shell row between">
          <Logo />
          <nav className="row desktop">
            <NavLink to="/listings">{t.marketplace}</NavLink>
            <Link className={hash === '#rates' ? 'active' : ''} to="/#rates">
              {t.rates}
            </Link>
          </nav>
          <div className="row tools">
            <label className="row language">
              <Globe2 size={17} />
              <span>{lang === 'en' ? 'EN' : lang === 'hi' ? 'हिं' : 'ਪੰ'}</span>
              <ChevronDown size={14} />
              <select aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)}>
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
                <option value="pa">ਪੰਜਾਬੀ</option>
              </select>
            </label>
            {!['/basket', '/checkout', '/farmer/dashboard', '/admin/dashboard'].includes(
              pathname,
            ) && (
              <Link
                className="icon basket"
                to="/basket"
                aria-label={'Basket, ' + cart.length + ' items'}
              >
                <ShoppingBasket />
                {cart.length > 0 && <em>{cart.length}</em>}
              </Link>
            )}
            {user ? (
              <button
                className="action"
                aria-label={onDashboard ? 'Account' : t.dashboard}
                aria-haspopup="dialog"
                onClick={() => set(true)}
              >
                <UserRound />
                <span>{onDashboard ? 'Account' : t.dashboard}</span>
              </button>
            ) : ['/login', '/register'].includes(pathname) ? null : (
              <Link className="action" to="/login">
                <UserRound />
                {t.signIn}
              </Link>
            )}
          </div>
        </div>
      </header>
      {drops.length > 0 && !['/wishlist', '/checkout', '/addresses'].includes(pathname) && (
        <div className="dropNotice" role="status">
          <Link to="/wishlist">
            {drops.length === 1
              ? drops[0].crop + ' dropped to ₹' + drops[0].pricePerKg + '/kg'
              : drops.length + ' wishlist prices dropped'}{' '}
            · View wishlist →
          </Link>
        </div>
      )}
      {menu && user && (
        <Dialog title={user.name} close={() => set(false)}>
          {!onDashboard && (
            <Link to={dashboard(user)} className="action" onClick={() => set(false)}>
              {t.dashboard}
            </Link>
          )}
          {['buyer', 'consumer'].includes(user.role) && (
            <>
              {pathname !== '/wishlist' && (
                <Link className="chip" to="/wishlist" onClick={() => set(false)}>
                  Wishlist
                </Link>
              )}
              {pathname !== '/addresses' && (
                <Link className="chip" to="/addresses" onClick={() => set(false)}>
                  Address book
                </Link>
              )}
            </>
          )}
          <button
            className="chip"
            onClick={async () => {
              if (await logout()) {
                set(false);
                navigate('/');
              }
            }}
          >
            Sign out
          </button>
        </Dialog>
      )}
    </>
  );
}
