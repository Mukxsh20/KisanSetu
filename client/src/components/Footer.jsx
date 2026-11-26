import React from 'react';
import { Link } from 'react-router-dom';
import { Sprout, ShieldCheck, MapPin, Heart } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="relative bg-kraft text-soil mt-28 border-t-2 border-soil">
      {/* Torn Paper Edge Top Divider */}
      <div className="absolute -top-4 left-0 right-0 w-full overflow-hidden leading-none z-10">
        <svg
          viewBox="0 0 1200 16"
          preserveAspectRatio="none"
          className="relative block w-full h-4 text-kraft fill-current"
        >
          <path d="M0,0 L20,12 L45,2 L70,14 L95,4 L120,16 L150,2 L180,14 L210,3 L240,15 L270,4 L300,16 L335,2 L370,14 L405,3 L440,16 L475,3 L510,15 L545,4 L580,16 L615,2 L650,14 L685,3 L720,15 L755,2 L790,14 L825,4 L860,16 L895,3 L930,15 L965,2 L1000,14 L1035,3 L1070,16 L1105,2 L1140,14 L1175,3 L1200,16 L1200,16 L0,16 Z"></path>
        </svg>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          
          {/* Column 1: Brand & Mandi Mission */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-turmeric border-2 border-soil shadow-hard-sm flex items-center justify-center text-soil font-black">
                <Sprout className="w-5 h-5 text-soil" strokeWidth={2.5} />
              </div>
              <span className="font-display font-black text-2xl tracking-tight text-soil">
                {t.brandName}
              </span>
            </div>
            <p className="text-sm leading-relaxed text-soil">
              {t.footerMotto}
            </p>
            <div className="pt-1">
              <span className="stamp-paddy font-bold text-xs">
                <ShieldCheck className="w-3.5 h-3.5 text-paddy" />
                <span>Verified Direct Mandi Network</span>
              </span>
            </div>
          </div>

          {/* Column 2: Mandi Hubs & Direct Clusters */}
          <div>
            <h4 className="font-display font-bold text-base text-soil mb-4 pb-1 border-b-2 border-soil/30">
              {t.quickLinks}
            </h4>
            <ul className="space-y-2.5 text-sm font-medium text-soil">
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-chilli shrink-0" />
                <span>{t.puneHub}</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-chilli shrink-0" />
                <span>{t.karnalHub}</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-chilli shrink-0" />
                <span>{t.varanasiHub}</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-chilli shrink-0" />
                <span>{t.shimlaHub}</span>
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-chilli shrink-0" />
                <span>{t.wayanadHub}</span>
              </li>
            </ul>
          </div>

          {/* Column 3: Mandi Principles & Direct Links */}
          <div>
            <h4 className="font-display font-bold text-base text-soil mb-4 pb-1 border-b-2 border-soil/30">
              Mandi Direct Navigation
            </h4>
            <ul className="space-y-2.5 text-sm font-semibold text-soil">
              <li>
                <Link to="/listings" className="hover:underline hover:text-turmeric-dark transition-colors">
                  → {t.marketplace}
                </Link>
              </li>
              <li>
                <Link to="/listings?category=Vegetables" className="hover:underline hover:text-turmeric-dark transition-colors">
                  → {t.vegetables}
                </Link>
              </li>
              <li>
                <Link to="/listings?category=Grains" className="hover:underline hover:text-turmeric-dark transition-colors">
                  → {t.grains}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:underline hover:text-turmeric-dark transition-colors">
                  → {t.sellAsFarmer}
                </Link>
              </li>
            </ul>

            <div className="mt-6 p-3 bg-chalk border-2 border-soil rounded-md shadow-hard-sm">
              <p className="font-display font-bold text-xs text-soil leading-snug">
                {t.indianQuote}
              </p>
            </div>
          </div>
        </div>

        {/* Demo Mode Role Switcher Bar */}
        <div className="mt-10 pt-6 border-t-2 border-soil/20">
          <div className="bg-[#FAF3E8] border-2 border-soil rounded-md p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-hard-sm">
            <div className="text-left">
              <span className="font-display font-black text-sm text-soil flex items-center gap-1.5">
                <span>🌾 Demo Mandi Evaluation Bar</span>
              </span>
              <p className="text-xs text-soil-muted mt-0.5">
                Switch user personas with 1-click to test different dashboard capabilities.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to="/login"
                state={{ role: 'farmer' }}
                className="px-3 py-1.5 rounded bg-turmeric text-soil font-bold text-xs border border-soil hover:bg-turmeric-hover transition-colors shadow-sm"
              >
                👨‍🌾 Farmer Persona
              </Link>
              <Link
                to="/login"
                state={{ role: 'buyer' }}
                className="px-3 py-1.5 rounded bg-[#D9B98A] text-soil font-bold text-xs border border-soil hover:bg-[#BA9863] transition-colors shadow-sm"
              >
                🛒 Buyer Persona
              </Link>
              <Link
                to="/login"
                state={{ role: 'admin' }}
                className="px-3 py-1.5 rounded bg-[#C23B22] text-chalk font-bold text-xs border border-soil hover:bg-[#9B2A15] transition-colors shadow-sm"
              >
                ⚖️ Admin Officer
              </Link>
            </div>
          </div>
        </div>

        {/* Footer Bottom Bar */}
        <div className="mt-8 pt-6 border-t-2 border-soil/20 flex flex-col sm:flex-row items-center justify-between text-sm text-soil font-medium gap-4">
          <p>{t.allRightsReserved}</p>
          <p className="flex items-center gap-1.5 font-bold">
            <span>Direct Agricultural Trade for India</span>
            <Heart className="w-4 h-4 text-chilli fill-chilli inline" />
          </p>
        </div>
      </div>
    </footer>
  );
}
