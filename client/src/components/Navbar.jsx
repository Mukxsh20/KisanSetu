import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Sprout, ShoppingBasket, Globe2, UserRound, ChevronDown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { useMarket, Dialog, Place, useWords } from './Market';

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
    { show, cart, drops } = useMarket(),
    w = useWords();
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
            <NavLink to="/">{t.home}</NavLink>
            <NavLink to="/listings">{t.marketplace}</NavLink>
            <Link to="/#rates">{t.rates}</Link>
            <Link to="/#growers">{w('Growers', 'किसान', 'ਕਿਸਾਨ')}</Link>
          </nav>
          <div className="row tools">
            <Place />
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
            <button
              className="icon basket"
              onClick={() => show('cart')}
              aria-label={'Basket, ' + cart.length + ' items'}
            >
              <ShoppingBasket />
              {cart.length > 0 && <em>{cart.length}</em>}
            </button>
            {user ? (
              <button
                className="action"
                aria-label={t.dashboard}
                aria-haspopup="dialog"
                onClick={() => set(true)}
              >
                <UserRound />
                <span>{t.dashboard}</span>
              </button>
            ) : (
              <Link className="action" to="/login">
                <UserRound />
                {t.signIn}
              </Link>
            )}
          </div>
        </div>
      </header>
      {drops.length > 0 && (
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
          <Link to={dashboard(user)} className="action" onClick={() => set(false)}>
            {t.dashboard}
          </Link>
          {['buyer', 'consumer'].includes(user.role) && (
            <>
              <Link className="chip" to="/basket" onClick={() => set(false)}>
                Your basket
              </Link>
              <Link className="chip" to="/wishlist" onClick={() => set(false)}>
                Wishlist
              </Link>
              <Link className="chip" to="/addresses" onClick={() => set(false)}>
                Address book
              </Link>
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
