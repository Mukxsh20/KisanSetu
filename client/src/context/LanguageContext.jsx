import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

export const translations = {
  en: {
    home: 'Home',
    marketplace: 'Marketplace',
    dashboard: 'Dashboard',
    signIn: 'Sign In',
    rates: 'Mandi Rates',
    cropHeader: 'Crop & Variety',
    mandiPriceHeader: 'Mandi Rate',
    kisanPriceHeader: 'Direct Rate',
    nearest: 'Nearest Farm',
    freshest: 'Freshest Harvest',
    lowestPrice: 'Lowest Price',
    highestPrice: 'Highest Price',
  },
  hi: {
    home: 'मुख्य पृष्ठ',
    marketplace: 'मंडी बाज़ार',
    dashboard: 'डैशबोर्ड',
    rates: 'मंडी भाव',
    signIn: 'लॉग इन करें',
    cropHeader: 'फसल व किस्म',
    mandiPriceHeader: 'मंडी भाव',
    kisanPriceHeader: 'सीधा भाव',
    nearest: 'निकटतम खेत',
    freshest: 'सबसे ताज़ा कटाई',
    lowestPrice: 'कम से कम दाम',
    highestPrice: 'अधिकतम दाम',
  },
  pa: {
    home: 'ਮੁੱਖ ਪੰਨਾ',
    marketplace: 'ਮੰਡੀ ਬਾਜ਼ਾਰ',
    dashboard: 'ਡੈਸ਼ਬੋਰਡ',
    rates: 'ਮੰਡੀ ਭਾਅ',
    signIn: 'ਲਾਗ ਇਨ',
    cropHeader: 'ਫ਼ਸਲ ਤੇ ਕਿਸਮ',
    mandiPriceHeader: 'ਮੰਡੀ ਭਾਅ',
    kisanPriceHeader: 'ਸਿੱਧਾ ਭਾਅ',
    nearest: 'ਸਭ ਤੋਂ ਨੇੜੇ ਦਾ ਖੇਤ',
    freshest: 'ਤਾਜ਼ੀ ਵਾਢੀ',
    lowestPrice: 'ਘੱਟ ਤੋਂ ਘੱਟ ਮੁੱਲ',
    highestPrice: 'ਵੱਧ ਤੋਂ ਵੱਧ ਮੁੱਲ',
  },
};

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    return localStorage.getItem('kisansetu_lang') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('kisansetu_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const t = translations[lang] || translations.en;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
