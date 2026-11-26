import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

export const translations = {
  en: {
    // Nav
    brandName: 'KisanSetu',
    brandSub: 'The Digital Mandi of India',
    home: 'Home',
    marketplace: 'Marketplace',
    howItWorks: 'Price Journey',
    forFarmers: 'For Farmers',
    forConsumers: 'For Consumers',
    dashboard: 'Dashboard',
    signIn: 'Sign In',
    getStarted: 'Get Started',
    demoSwitcher: 'Demo Mandi',
    searchPlaceholder: 'Search fresh crops, grains, fruits, farmers...',

    rates: 'Mandi Rates',
    buyerDashboard: 'Buyer Tracking',
    farmerDashboard: 'Farmer Studio',
    adminDashboard: 'Admin Center',

    // Hero
    heroTitle: 'Straight from the Field. Honest Mandi Prices.',
    heroSubtitle: 'Connecting India\'s hard-working growers directly with families and local buyers. Zero commission agents, 100% transparent rates.',
    browseProduce: 'Browse Fresh Produce',
    sellAsFarmer: 'Sell as a Farmer →',
    rateBoardTitle: "Today's Mandi Rate Board",
    rateBoardSub: 'Live Mandi Benchmark vs KisanSetu Farm Gate',
    cropHeader: 'Crop & Variety',
    mandiPriceHeader: 'Mandi Rate',
    kisanPriceHeader: 'Direct Rate',
    farmerGainsHeader: 'Farmer Gains',
    illustrativeNote: '* Illustrative district benchmark rates from APMC Mandis',

    // Price Journey
    priceJourneyTitle: 'The Real Cost of Intermediaries',
    priceJourneySubtitle: 'See where your ₹100 for farm produce actually goes in the traditional chain versus KisanSetu direct mandi.',
    traditionalChain: 'Traditional Multi-Tier Chain (Farmer earns only ₹35)',
    directChain: 'KisanSetu Direct Chain (Farmer earns ₹75, You save ₹20)',
    stepFarmer: 'Farmer',
    stepAgent: 'Commission Agent',
    stepWholesaler: 'Wholesaler',
    stepRetailer: 'City Retailer',
    stepConsumer: 'You (Consumer)',

    // Sack Tag Card
    organic: 'ORGANIC',
    verified: 'VERIFIED',
    natural: 'NATURAL (ZBNF)',
    harvested: 'Harvested',
    daysAgo: 'days ago',
    today: 'Today',
    stock: 'Stock available',
    mandiPriceWas: 'Mandi avg',
    buyNow: 'Buy Direct',
    callFarmer: 'Call Farmer',
    whatsapp: 'WhatsApp',
    viewDetails: 'Tag Details',

    // Farmers Section
    meetFarmersTitle: 'Meet the Growers Behind Your Food',
    meetFarmersSubtitle: 'Real Indian farmers growing clean crops with pride and hard work. Fair pay, direct respect.',
    yearsFarming: 'Years of Farming',
    acres: 'Acres Farm',

    // Marketplace Page
    marketTitle: 'Live Mandi Marketplace',
    marketSubtitle: 'Freshly harvested produce listed directly by verified farmers with live district benchmarks.',
    crateFilters: 'Crate Filter Labels',
    allProduce: 'All Crops',
    vegetables: 'Vegetables',
    grains: 'Grains & Pulses',
    fruits: 'Seasonal Fruits',
    spices: 'Spices & Herbs',
    oilseeds: 'Oilseeds',
    distanceRadius: 'Radius from Me',
    season: 'Crop Season',
    allSeasons: 'All Seasons',
    rabi: 'Rabi (Winter)',
    kharif: 'Kharif (Monsoon)',
    zaid: 'Zaid (Summer)',
    organicOnly: 'Organic Certified Only',
    sortBy: 'Sort By',
    nearest: 'Nearest Farm',
    freshest: 'Freshest Harvest',
    lowestPrice: 'Lowest Price',
    highestPrice: 'Highest Price',
    showingListings: 'fresh farm listings ready for harvest delivery',
    noListingsFound: 'No produce crate matches your filter',
    resetFilters: 'Reset Rate Filters',

    // Footer
    footerMotto: 'KisanSetu is built for the Indian farmer. Fair remuneration, transparent weighing, and healthy fresh food for every Indian household.',
    indianQuote: '“जय जवान, जय किसान — अन्नदाता सुखी भवः”',
    quickLinks: 'Mandi Hubs',
    puneHub: 'Pune & Nashik (MH)',
    karnalHub: 'Karnal & Kurukshetra (HR)',
    varanasiHub: 'Varanasi & Gorakhpur (UP)',
    shimlaHub: 'Shimla & Solan (HP)',
    wayanadHub: 'Wayanad & Idukki (KL)',
    allRightsReserved: '© 2026 KisanSetu — The Digital Mandi of India. All rights reserved.',
  },

  hi: {
    // Nav
    brandName: 'किसानसेतु',
    brandSub: 'भारत की डिजिटल मंडी',
    home: 'मुख्य पृष्ठ',
    marketplace: 'मंडी बाज़ार',
    howItWorks: 'मूल्य यात्रा',
    forFarmers: 'किसानों के लिए',
    forConsumers: 'उपभोक्ताओं के लिए',
    dashboard: 'डैशबोर्ड',
    rates: 'मंडी भाव',
    buyerDashboard: 'खरीदार ट्रैकिंग',
    farmerDashboard: 'किसान स्टूडियो',
    adminDashboard: 'एडमिन केंद्र',
    signIn: 'लॉग इन करें',
    getStarted: 'शुरू करें',
    demoSwitcher: 'डेमो मंडी',
    searchPlaceholder: 'ताज़ा फसल, अनाज, फल, किसान खोजें...',

    // Hero
    heroTitle: 'सीधे खेतों से ताज़ा उपज। सच्चा और उचित भाव।',
    heroSubtitle: 'देश के अन्नदाताओं को सीधे परिवारों और खरीदारों से जोड़ना। बिचौलियों का शून्य कमीशन, 100% पारदर्शी दाम।',
    browseProduce: 'ताज़ा उपज देखें',
    sellAsFarmer: 'किसान के रूप में बेचें →',
    rateBoardTitle: 'आज का मंडी भाव बोर्ड',
    rateBoardSub: 'एपीएमसी मंडी दर बनाम किसानसेतु सीधा भाव',
    cropHeader: 'फसल व किस्म',
    mandiPriceHeader: 'मंडी भाव',
    kisanPriceHeader: 'सीधा भाव',
    farmerGainsHeader: 'किसान को लाभ',
    illustrativeNote: '* सांकेतिक जिला एपीएमसी मंडी दरें',

    // Price Journey
    priceJourneyTitle: 'बिचौलियों की असली लागत',
    priceJourneySubtitle: 'देखें कि पारंपरिक व्यवस्था में आपके ₹100 में से किसान को कितना मिलता है बनाम किसानसेतु में।',
    traditionalChain: 'पारंपरिक व्यवस्था (किसान को सिर्फ ₹35 मिलते हैं)',
    directChain: 'किसानसेतु सीधी व्यवस्था (किसान को ₹75 मिलते हैं, आपकी ₹20 बचत)',
    stepFarmer: 'किसान',
    stepAgent: 'आढ़ती / दलाल',
    stepWholesaler: 'थोक व्यापारी',
    stepRetailer: 'खुदरा विक्रेता',
    stepConsumer: 'आप (उपभोक्ता)',

    // Sack Tag Card
    organic: 'जैविक (ORGANIC)',
    verified: 'सत्यापित',
    natural: 'प्राकृतिक खेती',
    harvested: 'कटाई',
    daysAgo: 'दिन पहले',
    today: 'आज ही',
    stock: 'उपलब्ध मात्रा',
    mandiPriceWas: 'मंडी औसत',
    buyNow: 'सीधे खरीदें',
    callFarmer: 'किसान को कॉल करें',
    whatsapp: 'व्हाट्सएप',
    viewDetails: 'टैग विवरण',

    // Farmers Section
    meetFarmersTitle: 'मिलिए अपने अन्नदाताओं से',
    meetFarmersSubtitle: 'मेहनत और ईमानदारी से शुद्ध अन्न उगाने वाले हमारे किसान साथी। उचित दाम, पूरा सम्मान।',
    yearsFarming: 'खेती का अनुभव',
    acres: 'एकड़ खेत',

    // Marketplace Page
    marketTitle: 'सीधा मंडी बाज़ार',
    marketSubtitle: 'सत्यापित किसानों द्वारा सीधे सूचीबद्ध ताज़ा फसलें और पारदर्शी दाम।',
    crateFilters: 'मंडी फ़िल्टर',
    allProduce: 'सभी फसलें',
    vegetables: 'ताज़ी सब्ज़ियाँ',
    grains: 'अनाज और दालें',
    fruits: 'मौसमी फल',
    spices: 'मसाले व जड़ी-बूटियाँ',
    oilseeds: 'तिलहन',
    distanceRadius: 'मुझसे दूरी',
    season: 'फसल का मौसम',
    allSeasons: 'सभी मौसम',
    rabi: 'रबी (सर्दियां)',
    kharif: 'खरीफ (मानसून)',
    zaid: 'जायद (गर्मी)',
    organicOnly: 'केवल प्रमाणित जैविक',
    sortBy: 'क्रमबद्ध करें',
    nearest: 'निकटतम खेत',
    freshest: 'सबसे ताज़ा कटाई',
    lowestPrice: 'कम से कम दाम',
    highestPrice: 'अधिकतम दाम',
    showingListings: 'ताज़ा फसलें खेत से डिलीवरी के लिए उपलब्ध हैं',
    noListingsFound: 'आपके फ़िल्टर के अनुसार कोई फसल नहीं मिली',
    resetFilters: 'फ़िल्टर हटाएं',

    // Footer
    footerMotto: 'किसानसेतु भारतीय किसान के सम्मान और समृद्धि के लिए समर्पित है। सही तौल, सच्चा दाम, और हर घर तक शुद्ध आहार।',
    indianQuote: '“जय जवान, जय किसान — अन्नदाता सुखी भवः”',
    quickLinks: 'प्रमुख मंडी केंद्र',
    puneHub: 'पुणे व नासिक (महाराष्ट्र)',
    karnalHub: 'करनाल व कुरुक्षेत्र (हरियाणा)',
    varanasiHub: 'वाराणसी व गोरखपुर (उत्तर प्रदेश)',
    shimlaHub: 'शिमला व सोलन (हिमाचल)',
    wayanadHub: 'वायनाड व इडुक्की (केरल)',
    allRightsReserved: '© 2026 किसानसेतु — भारत की डिजिटल मंडी। सर्वाधिकार सुरक्षित।',
  },

  pa: {
    // Nav
    brandName: 'ਕਿਸਾਨਸੇਤੂ',
    brandSub: 'ਭਾਰਤ ਦੀ ਡਿਜੀਟਲ ਮੰਡੀ',
    home: 'ਮੁੱਖ ਪੰਨਾ',
    marketplace: 'ਮੰਡੀ ਬਾਜ਼ਾਰ',
    howItWorks: 'ਮੁੱਲ ਯਾਤਰਾ',
    forFarmers: 'ਕਿਸਾਨਾਂ ਲਈ',
    forConsumers: 'ਗਾਹਕਾਂ ਲਈ',
    dashboard: 'ਡੈਸ਼ਬੋਰਡ',
    rates: 'ਮੰਡੀ ਭਾਅ',
    buyerDashboard: 'ਗਾਹਕ ਟਰੈਕਿੰਗ',
    farmerDashboard: 'ਕਿਸਾਨ ਸਟੂਡੀਓ',
    adminDashboard: 'ਐਡਮਿਨ ਕੇਂਦਰ',
    signIn: 'ਲਾਗ ਇਨ',
    getStarted: 'ਸ਼ੁਰੂ ਕਰੋ',
    demoSwitcher: 'ਡੈਮੋ ਮੰਡੀ',
    searchPlaceholder: 'ਤਾਜ਼ੀ ਫ਼ਸਲ, ਅਨਾਜ, ਫਲ, ਕਿਸਾਨ ਖੋਜੋ...',

    // Hero
    heroTitle: 'ਖੇਤਾਂ ਚੋਂ ਸਿੱਧੀ ਤਾਜ਼ੀ ਫ਼ਸਲ। ਸੱਚਾ ਤੇ ਵਾਜਬ ਭਾਅ।',
    heroSubtitle: 'ਅੰਨਦਾਤਿਆਂ ਨੂੰ ਸਿੱਧਾ ਖਪਤਕਾਰਾਂ ਤੇ ਪਰਿਵਾਰਾਂ ਨਾਲ ਜੋੜਨਾ। ਵਿਚੋਲਿਆਂ ਦੀ ਕੋਈ ਕਮਿਸ਼ਨ ਨਹੀਂ, 100% ਪਾਰਦਰਸ਼ੀ ਰੇਟ।',
    browseProduce: 'ਤਾਜ਼ੀ ਫ਼ਸਲ ਦੇਖੋ',
    sellAsFarmer: 'ਕਿਸਾਨ ਵਜੋਂ ਵੇਚੋ →',
    rateBoardTitle: 'ਅੱਜ ਦਾ ਮੰਡੀ ਭਾਅ ਬੋਰਡ',
    rateBoardSub: 'ਸਰਕਾਰੀ ਮੰਡੀ ਰੇਟ ਬਨਾਮ ਕਿਸਾਨਸੇਤੂ ਸਿੱਧਾ ਰੇਟ',
    cropHeader: 'ਫ਼ਸਲ ਤੇ ਕਿਸਮ',
    mandiPriceHeader: 'ਮੰਡੀ ਭਾਅ',
    kisanPriceHeader: 'ਸਿੱਧਾ ਭਾਅ',
    farmerGainsHeader: 'ਕਿਸਾਨ ਦਾ ਮੁਨਾਫ਼ਾ',
    illustrativeNote: '* ਸੰਕੇਤਕ ਜ਼ਿਲ੍ਹਾ ਮੰਡੀ ਭਾਅ ਦਰਾਂ',

    // Price Journey
    priceJourneyTitle: 'ਵਿਚੋਲਿਆਂ ਦਾ ਅਸਲ ਖ਼ਰਚਾ',
    priceJourneySubtitle: 'ਦੇਖੋ ਕਿ ਪੁਰਾਣੇ ਸਿਸਟਮ ਵਿੱਚ ਤੁਹਾਡੇ ₹100 ਵਿੱਚੋਂ ਕਿਸਾਨ ਨੂੰ ਕਿੰਨਾ ਮਿਲਦਾ ਹੈ ਅਤੇ ਕਿਸਾਨਸੇਤੂ ਵਿੱਚ ਕਿੰਨਾ।',
    traditionalChain: 'ਪੁਰਾਣਾ ਸਿਸਟਮ (ਕਿਸਾਨ ਨੂੰ ਸਿਰਫ਼ ₹35 ਮਿਲਦੇ ਹਨ)',
    directChain: 'ਕਿਸਾਨਸੇਤੂ ਸਿੱਧਾ ਸਿਸਟਮ (ਕਿਸਾਨ ਨੂੰ ₹75 ਮਿਲਦੇ ਹਨ, ਤੁਹਾਡੀ ₹20 ਬਚਤ)',
    stepFarmer: 'ਕਿਸਾਨ',
    stepAgent: 'ਆੜ੍ਹਤੀਆ',
    stepWholesaler: 'ਥੋਕ ਵਪਾਰੀ',
    stepRetailer: 'ਦੁਕਾਨਦਾਰ',
    stepConsumer: 'ਤੁਸੀਂ (ਗਾਹਕ)',

    // Sack Tag Card
    organic: 'ਜੈਵਿਕ (ORGANIC)',
    verified: 'ਤਸਦੀਕਸ਼ੁਦਾ',
    natural: 'ਕੁਦਰਤੀ ਖੇਤੀ',
    harvested: 'ਵਾਢੀ',
    daysAgo: 'ਦਿਨ ਪਹਿਲਾਂ',
    today: 'ਅੱਜ ਹੀ',
    stock: 'ਉਪਲਬਧ ਸਟਾਕ',
    mandiPriceWas: 'ਮੰਡੀ ਔਸਤ',
    buyNow: 'ਸਿੱਧਾ ਖਰੀਦੋ',
    callFarmer: 'ਕਿਸਾਨ ਨੂੰ ਕਾਲ ਕਰੋ',
    whatsapp: 'ਵਟਸਐਪ',
    viewDetails: 'ਵੇਰਵਾ ਦੇਖੋ',

    // Farmers Section
    meetFarmersTitle: 'ਮਿਲੋ ਆਪਣੇ ਮਿਹਨਤੀ ਅੰਨਦਾਤਿਆਂ ਨੂੰ',
    meetFarmersSubtitle: 'ਖੇਤਾਂ ਵਿੱਚ ਇਮਾਨਦਾਰੀ ਨਾਲ ਸ਼ੁੱਧ ਅੰਨ ਉਗਾਉਣ ਵਾਲੇ ਸਾਡੇ ਕਿਸਾਨ ਵੀਰ। ਵਾਜਬ ਮੁੱਲ, ਪੂਰਾ ਸਤਿਕਾਰ।',
    yearsFarming: 'ਖੇਤੀ ਦਾ ਤਜਰਬਾ',
    acres: 'ਏਕੜ ਜ਼ਮੀਨ',

    // Marketplace Page
    marketTitle: 'ਲਾਈਵ ਮੰਡੀ ਬਾਜ਼ਾਰ',
    marketSubtitle: 'ਕਿਸਾਨਾਂ ਵੱਲੋਂ ਸਿੱਧੀ ਸੂਚੀਬੱਧ ਤਾਜ਼ੀ ਫ਼ਸਲ ਅਤੇ ਸਹੀ ਸਰਕਾਰੀ ਮੰਡੀ ਮੁੱਲ।',
    crateFilters: 'ਮੰਡੀ ਫ਼ਿਲਟਰ',
    allProduce: 'ਸਾਰੀਆਂ ਫ਼ਸਲਾਂ',
    vegetables: 'ਤਾਜ਼ੀਆਂ ਸਬਜ਼ੀਆਂ',
    grains: 'ਅਨਾਜ ਤੇ ਦਾਲਾਂ',
    fruits: 'ਮੌਸਮੀ ਫਲ',
    spices: 'ਮਸਾਲੇ',
    oilseeds: 'ਤੇਲ ਬੀਜ',
    distanceRadius: 'ਮੇਰੇ ਤੋਂ ਦੂਰੀ',
    season: 'ਫ਼ਸਲੀ ਮੌਸਮ',
    allSeasons: 'ਸਾਰੇ ਮੌਸਮ',
    rabi: 'ਹਾੜ੍ਹੀ (ਸਿਆਲ)',
    kharif: 'ਸਾਉਣੀ (ਮਾਨਸੂਨ)',
    zaid: 'ਜ਼ੈਦ (ਗਰਮੀਆਂ)',
    organicOnly: 'ਸਿਰਫ਼ ਜੈਵਿਕ ਸਰਟੀਫਾਈਡ',
    sortBy: 'ਤਰਤੀਬ ਦਿਓ',
    nearest: 'ਸਭ ਤੋਂ ਨੇੜੇ ਦਾ ਖੇਤ',
    freshest: 'ਤਾਜ਼ੀ ਵਾਢੀ',
    lowestPrice: 'ਘੱਟ ਤੋਂ ਘੱਟ ਮੁੱਲ',
    highestPrice: 'ਵੱਧ ਤੋਂ ਵੱਧ ਮੁੱਲ',
    showingListings: 'ਤਾਜ਼ੀ ਫ਼ਸਲਾਂ ਡਿਲੀਵਰੀ ਲਈ ਤਿਆਰ ਹਨ',
    noListingsFound: 'ਤੁਹਾਡੇ ਫ਼ਿਲਟਰ ਮੁਤਾਬਕ ਕੋਈ ਫ਼ਸਲ ਨਹੀਂ ਮਿਲੀ',
    resetFilters: 'ਫ਼ਿਲਟਰ ਹਟਾਓ',

    // Footer
    footerMotto: 'ਕਿਸਾਨਸੇਤੂ ਪੰਜਾਬ ਅਤੇ ਭਾਰਤ ਦੇ ਕਿਸਾਨਾਂ ਦੀ ਖ਼ੁਸ਼ਹਾਲੀ ਲਈ ਬਣਿਆ ਹੈ। ਸਹੀ ਤੋਲ, ਪੂਰਾ ਮੁੱਲ, ਅਤੇ ਹਰ ਘਰ ਤੱਕ ਸ਼ੁੱਧ ਅੰਨ।',
    indianQuote: '“ਜੈ ਜਵਾਨ, ਜੈ ਕਿਸਾਨ — ਅੰਨਦਾਤਾ ਸੁਖੀ ਭਵਃ”',
    quickLinks: 'ਪ੍ਰਮੁੱਖ ਮੰਡੀਆਂ',
    puneHub: 'ਪੁਣੇ ਤੇ ਨਾਸਿਕ (ਮਹਾਰਾਸ਼ਟਰ)',
    karnalHub: 'ਕਰਨਾਲ ਤੇ ਕੁਰੂਕਸ਼ੇਤਰ (ਹਰਿਆਣਾ)',
    varanasiHub: 'ਵਾਰਾਣਸੀ (ਯੂ.ਪੀ.)',
    shimlaHub: 'ਸ਼ਿਮਲਾ (ਹਿਮਾਚਲ)',
    wayanadHub: 'ਵਾਇਨਾਡ (ਕੇਰਲ)',
    allRightsReserved: '© 2026 ਕਿਸਾਨਸੇਤੂ — ਭਾਰਤ ਦੀ ਡਿਜੀਟਲ ਮੰਡੀ। ਸਾਰੇ ਹੱਕ ਰਾਖਵੇਂ ਹਨ।',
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
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
