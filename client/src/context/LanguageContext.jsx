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
    priceJourneyTitle: 'The Real Cost of Intermediaries',
    priceJourneySubtitle:
      'See where your ₹100 for farm produce actually goes in the traditional chain versus KisanSetu direct mandi.',
    traditionalChain: 'Traditional Multi-Tier Chain (Farmer earns only ₹35)',
    directChain: 'KisanSetu Direct Chain (Farmer earns ₹75, You save ₹20)',
    meetFarmersTitle: 'Meet the Growers Behind Your Food',
    meetFarmersSubtitle:
      'Real Indian farmers growing clean crops with pride and hard work. Fair pay, direct respect.',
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
    priceJourneyTitle: 'बिचौलियों की असली लागत',
    priceJourneySubtitle:
      'देखें कि पारंपरिक व्यवस्था में आपके ₹100 में से किसान को कितना मिलता है बनाम किसानसेतु में।',
    traditionalChain: 'पारंपरिक व्यवस्था (किसान को सिर्फ ₹35 मिलते हैं)',
    directChain: 'किसानसेतु सीधी व्यवस्था (किसान को ₹75 मिलते हैं, आपकी ₹20 बचत)',
    meetFarmersTitle: 'मिलिए अपने अन्नदाताओं से',
    meetFarmersSubtitle:
      'मेहनत और ईमानदारी से शुद्ध अन्न उगाने वाले हमारे किसान साथी। उचित दाम, पूरा सम्मान।',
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
    priceJourneyTitle: 'ਵਿਚੋਲਿਆਂ ਦਾ ਅਸਲ ਖ਼ਰਚਾ',
    priceJourneySubtitle:
      'ਦੇਖੋ ਕਿ ਪੁਰਾਣੇ ਸਿਸਟਮ ਵਿੱਚ ਤੁਹਾਡੇ ₹100 ਵਿੱਚੋਂ ਕਿਸਾਨ ਨੂੰ ਕਿੰਨਾ ਮਿਲਦਾ ਹੈ ਅਤੇ ਕਿਸਾਨਸੇਤੂ ਵਿੱਚ ਕਿੰਨਾ।',
    traditionalChain: 'ਪੁਰਾਣਾ ਸਿਸਟਮ (ਕਿਸਾਨ ਨੂੰ ਸਿਰਫ਼ ₹35 ਮਿਲਦੇ ਹਨ)',
    directChain: 'ਕਿਸਾਨਸੇਤੂ ਸਿੱਧਾ ਸਿਸਟਮ (ਕਿਸਾਨ ਨੂੰ ₹75 ਮਿਲਦੇ ਹਨ, ਤੁਹਾਡੀ ₹20 ਬਚਤ)',
    meetFarmersTitle: 'ਮਿਲੋ ਆਪਣੇ ਮਿਹਨਤੀ ਅੰਨਦਾਤਿਆਂ ਨੂੰ',
    meetFarmersSubtitle: 'ਖੇਤਾਂ ਵਿੱਚ ਇਮਾਨਦਾਰੀ ਨਾਲ ਸ਼ੁੱਧ ਅੰਨ ਉਗਾਉਣ ਵਾਲੇ ਸਾਡੇ ਕਿਸਾਨ ਵੀਰ। ਵਾਜਬ ਮੁੱਲ, ਪੂਰਾ ਸਤਿਕਾਰ।',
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
