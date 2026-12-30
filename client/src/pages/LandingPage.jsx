import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, ChevronRight } from 'lucide-react';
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
import { useAuth } from '../context/AuthContext';
import RateBoard from '../components/RateBoard';
export default function LandingPage() {
  const { t } = useLanguage(),
    w = useWords(),
    { local, district, coords, choose } = useMarket();
  const { user } = useAuth();
  const data = useListings({ limit: 8, sort: 'harvest', ...local });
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
          <h1>{w('Buy directly from farmers', 'सीधे किसानों से खरीदें', 'ਸਿੱਧਾ ਕਿਸਾਨਾਂ ਤੋਂ ਖਰੀਦੋ')}</h1>
          <SearchBox />
          {!user && (
            <Link to="/register" className="growerJoin">
              {w('Register as a grower', 'किसान पंजीकरण', 'ਕਿਸਾਨ ਰਜਿਸਟ੍ਰੇਸ਼ਨ')}
            </Link>
          )}
        </div>
        <div className="heroImage">
          <img
            fetchPriority="high"
            src="/harvest-1280.webp"
            srcSet="/harvest-640.webp 640w, /harvest-1280.webp 1280w"
            sizes="(max-width:760px) 100vw, 50vw"
            alt="A grower holding a crate of tomatoes, aubergines and carrots"
          />
        </div>
      </div>
      <section>
        <div className="row between">
          <h2>{w('Shop by category', 'श्रेणी से खरीदें', 'ਸ਼੍ਰੇਣੀ ਚੁਣੋ')}</h2>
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
          <Place />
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
              {coords || district ? (
                <>
                  {w('No produce nearby.', 'यहाँ कोई फसल नहीं मिली।', 'ਨੇੜੇ ਕੋਈ ਫ਼ਸਲ ਨਹੀਂ ਮਿਲੀ।')}{' '}
                  <button onClick={() => choose('')}>Browse all India</button>
                </>
              ) : (
                w('No produce listed yet.', 'अभी कोई फसल उपलब्ध नहीं है।', 'ਹਾਲੇ ਕੋਈ ਫ਼ਸਲ ਉਪਲਬਧ ਨਹੀਂ ਹੈ।')
              )}
            </div>
          )}
        </Results>
      </section>
      {growers.length > 0 && (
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
        </section>
      )}
      <RateBoard listings={data.listings} />
    </div>
  );
}
