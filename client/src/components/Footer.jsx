import React from 'react';
import { Link } from 'react-router-dom';
import { Logo } from './Navbar';
import { useLanguage } from '../context/LanguageContext';
export default function Footer() {
  const { t } = useLanguage();
  return (
    <footer>
      <div className="shell row between wrap">
        <Logo />
        <Link to="/listings">{t.marketplace}</Link>
        <Link to="/#rates">{t.rates}</Link>
        <Link to="/#growers">{t.meetFarmersTitle || 'Growers'}</Link>
        <Link to="/register">{t.getStarted} →</Link>
      </div>
    </footer>
  );
}
