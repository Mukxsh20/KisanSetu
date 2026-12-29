import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Sun, Leaf, ChevronRight } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  useMarket,
  SearchBox,
  categories,
  useListings,
  Results,
  useWords,
  Place,
} from '../components/Market';
import ListingCard, { Crop } from '../components/ListingCard';
import PriceJourney from '../components/PriceJourney';
import RateBoard from '../components/RateBoard';
export default function LandingPage() {
  const { t } = useLanguage(),
    w = useWords(),
    { local, district, coords, choose } = useMarket();
  const month = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
  const data = useListings({ limit: 24, sort: 'harvest', ...local });
  const growers = [
    ...new Map(
      data.listings.filter((l) => l.farmerId?.verified).map((l) => [l.farmerId._id, l.farmerId]),
    ).values(),
  ];
  const labels = w(
    categories,
    ['सब्ज़ियाँ', 'फल', 'अनाज', 'दालें', 'मसाले', 'तिलहन'],
    ['ਸਬਜ਼ੀਆਂ', 'ਫਲ', 'ਅਨਾਜ', 'ਦਾਲਾਂ', 'ਮਸਾਲੇ', 'ਤੇਲ ਬੀਜ'],
  );
  return (
    <div className="shell home">
      <div className="hero">
        <div className="intro">
          <div className="eyebrow">
            <Leaf size={17} />
            {w('India’s digital mandi', 'भारत की डिजिटल मंडी', 'ਭਾਰਤ ਦੀ ਡਿਜੀਟਲ ਮੰਡੀ')}
          </div>
          <h1>
            {w('Farm fresh.', 'खेत से ताज़ा।', 'ਖੇਤ ਤੋਂ ਤਾਜ਼ਾ।')}
            <br />
            <i>{w('Farmer direct.', 'सीधे किसान से।', 'ਸਿੱਧਾ ਕਿਸਾਨ ਤੋਂ।')}</i>
          </h1>
          <p>
            {w(
              'Discover local produce, compare mandi prices and buy straight from Indian growers.',
              t.heroSubtitle,
              t.heroSubtitle,
            )}
          </p>
          <SearchBox />
          <div className="popular row wrap">
            <b>{w('Popular', 'लोकप्रिय', 'ਪ੍ਰਸਿੱਧ')}</b>
            {['Tomato', 'Wheat', 'Onion'].map((c) => (
              <Link key={c} to={'/listings?search=' + c}>
                {c}
              </Link>
            ))}
          </div>
        </div>
        <div className="heroImage">
          <img
            src="/harvest-1280.webp"
            srcSet="/harvest-640.webp 640w, /harvest-1280.webp 1280w"
            sizes="(max-width:760px) 100vw, 50vw"
            alt="A grower holding a crate of tomatoes, aubergines and carrots"
          />
          <Link to="/register" className="sell">
            <Sun />
            {w('Sell your harvest', 'अपनी फ़सल बेचें', 'ਆਪਣੀ ਫ਼ਸਲ ਵੇਚੋ')}
            <ArrowRight />
          </Link>
        </div>
      </div>
      <section>
        <div className="row between">
          <h2>{w('Shop by category', 'श्रेणी से खरीदें', 'ਸ਼੍ਰੇਣੀ ਚੁਣੋ')}</h2>
          <Link className="more" to="/listings">
            {w('View all', 'सभी देखें', 'ਸਾਰੇ ਵੇਖੋ')}
            <ArrowRight />
          </Link>
        </div>
        <div className="categories">
          {categories.slice(0, 6).map((c, i) => (
            <Link key={c} to={'/listings?category=' + c}>
              <Crop category={c} />
              {labels[i]}
            </Link>
          ))}
        </div>
      </section>
      <section>
        <div className="row between wrap">
          <h2>
            {coords || district
              ? w('Harvests near you', 'आसपास की फसलें', 'ਨੇੜੇ ਦੀਆਂ ਫ਼ਸਲਾਂ')
              : w('Latest harvests', 'नई फसलें', 'ਤਾਜ਼ੀਆਂ ਫ਼ਸਲਾਂ')}
          </h2>
          <div className="row wrap">
            <Link className="chip" to={'/listings?harvestMonth=' + month}>
              {w('This month’s harvest', 'इस महीने की फसल', 'ਇਸ ਮਹੀਨੇ ਦੀ ਫ਼ਸਲ')}
            </Link>
            <Place />
          </div>
        </div>
        <Results data={data}>
          {data.listings.length ? (
            <div className="products">
              {data.listings.slice(0, 4).map((l) => (
                <ListingCard listing={l} key={l._id} />
              ))}
            </div>
          ) : (
            <div className="notice">
              No listings here yet. <button onClick={() => choose('')}>Browse all India</button>
            </div>
          )}
        </Results>
      </section>
      <section id="growers">
        <h2>{w('Meet the growers', 'किसानों से मिलें', 'ਕਿਸਾਨਾਂ ਨੂੰ ਮਿਲੋ')}</h2>
        <div className="products">
          {growers.slice(0, 4).map((g) => (
            <Link className="panel" key={g._id} to={'/listings?farmer=' + g._id}>
              <BadgeCheck />
              <h3>{g.name}</h3>
              {g.location?.district}
              <p>{g.farmerDetails?.primaryCrops?.join(' · ')}</p>
              <span className="more">
                View farm <ChevronRight />
              </span>
            </Link>
          ))}
        </div>
        {!growers.length && <p>No verified grower profiles available for this selection.</p>}
      </section>
      <RateBoard listings={data.listings} />
      <details className="panel mb-10">
        <summary className="cursor-pointer font-bold">{t.howItWorks} · Tomato example</summary>
        <PriceJourney />
      </details>
    </div>
  );
}
