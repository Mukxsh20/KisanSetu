import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  Sprout,
  ShoppingBag,
  MapPin,
  Lock,
  Phone,
  User,
  AtSign,
  ArrowRight,
  Loader2,
  AlertCircle,
  Navigation,
} from 'lucide-react';

import cities from '../cities.json';
const POPULAR_DISTRICTS = [
  { name: 'Pune', state: 'Maharashtra', coords: [73.8567, 18.5204] },
  { name: 'Nashik', state: 'Maharashtra', coords: [73.7898, 19.9975] },
  { name: 'Karnal', state: 'Haryana', coords: [76.9848, 29.6857] },
  { name: 'Varanasi', state: 'Uttar Pradesh', coords: [82.9739, 25.3176] },
  { name: 'Shimla', state: 'Himachal Pradesh', coords: [77.1734, 31.1048] },
  { name: 'Wayanad', state: 'Kerala', coords: [76.132, 11.6854] },
  { name: 'Indore', state: 'Madhya Pradesh', coords: [75.8577, 22.7196] },
  { name: 'Guntur', state: 'Andhra Pradesh', coords: [80.4365, 16.3067] },
  { name: 'Nagpur', state: 'Maharashtra', coords: [79.0882, 21.1458] },
];
for (const c of cities)
  if (!POPULAR_DISTRICTS.some((d) => d.name === c.name))
    POPULAR_DISTRICTS.push({ ...c, coords: c.point });
export default function RegisterPage() {
  const { register } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const from = useLocation().state?.from?.pathname;
  const [role, setRole] = useState(from ? 'buyer' : 'farmer');
  const [formData, setFormData] = useState({
    username: '',
    name: '',
    phone: '',
    password: '',
    village: '',
    district: 'Pune',
    state: 'Maharashtra',
    farmSizeAcres: 5,
    primaryCrops: 'Wheat, Tomato',
    farmingType: 'Organic',
  });
  const [coords, setCoords] = useState([73.8567, 18.5204]);
  const [geoStatus, setGeoStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleDistrictChange = (distName) => {
    const found = POPULAR_DISTRICTS.find((d) => d.name === distName);
    if (found) {
      setFormData({ ...formData, district: found.name, state: found.state });
      setCoords(found.coords);
    } else {
      setFormData({ ...formData, district: distName });
    }
  };

  const handleDetectGPS = () => {
    if ('geolocation' in navigator) {
      setGeoStatus('Locating via GPS...');
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCoords([pos.coords.longitude, pos.coords.latitude]);
          setGeoStatus(
            `GPS Locked: [${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}]`,
          );
        },
        (err) => {
          setGeoStatus('GPS access denied. Using district center.');
        },
      );
    } else {
      setGeoStatus('Geolocation not supported in browser.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        username: formData.username.toLowerCase().trim(),
        name: formData.name,
        phone: formData.phone,
        password: formData.password,
        role,
        location: {
          village: formData.village,
          district: formData.district,
          state: formData.state,
          coordinates: coords,
        },
      };

      if (role === 'farmer') {
        payload.farmerDetails = {
          farmSizeAcres: parseFloat(formData.farmSizeAcres) || 5,
          primaryCrops: formData.primaryCrops.split(',').map((c) => c.trim()),
          farmingType: formData.farmingType,
          kycDocumentNote: 'Initial registration — pending administrative approval.',
        };
      }

      const res = await register(payload);
      if (res.success) {
        if (role === 'farmer') navigate('/farmer/dashboard');
        else navigate(from || '/buyer/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-md bg-turmeric border-2 border-soil flex items-center justify-center mx-auto shadow-hard-sm">
            <Sprout className="w-7 h-7 text-soil" strokeWidth={2.5} />
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-black text-soil">
            Create an account
          </h2>
          <p className="text-xs text-soil-muted font-medium">
            Choose how you want to use KisanSetu.
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-2 gap-3 p-1.5 bg-kraft border-2 border-soil rounded-md shadow-hard-sm">
          <button
            type="button"
            aria-pressed={role === 'farmer'}
            onClick={() => setRole('farmer')}
            className={`flex items-center justify-center gap-2 py-3 rounded text-xs font-bold ${
              role === 'farmer'
                ? 'bg-soil text-chalk shadow-sm'
                : 'text-soil hover:bg-kraft-dark/40'
            }`}
          >
            <Sprout className="w-4 h-4" />
            <span>Sell produce</span>
          </button>
          <button
            type="button"
            aria-pressed={role === 'buyer'}
            onClick={() => setRole('buyer')}
            className={`flex items-center justify-center gap-2 py-3 rounded text-xs font-bold ${
              role === 'buyer' ? 'bg-soil text-chalk shadow-sm' : 'text-soil hover:bg-kraft-dark/40'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Buy produce</span>
          </button>
        </div>

        {/* Form Container */}
        <div className="bg-chalk border-3 border-soil rounded-md p-6 sm:p-8 space-y-6 shadow-hard-lg">
          {error && (
            <div
              role="alert"
              className="p-3 rounded bg-chilli-light border-2 border-chilli text-chilli text-xs flex items-center gap-2 font-bold"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-xs font-bold text-soil mb-1.5 font-mono"
              >
                Unique Username <span className="text-chilli">*</span>
              </label>
              <div className="relative">
                <AtSign className="w-4 h-4 text-soil absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="username"
                  autoComplete="username"
                  type="text"
                  required
                  pattern="[a-zA-Z0-9_]{3,30}"
                  placeholder={role === 'farmer' ? 'e.g. ramesh_farmer' : 'e.g. priya_buyer'}
                  value={formData.username}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      username: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''),
                    })
                  }
                  className="input-mandi input-with-icon w-full text-sm font-mono lowercase"
                />
              </div>
              <p className="text-[10px] text-soil-muted mt-1">
                Must be unique: 3-30 letters, numbers, or underscores
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="name"
                  className="block text-xs font-bold text-soil mb-1.5 font-mono"
                >
                  Full Name / Entity
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-soil absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="name"
                    type="text"
                    required
                    placeholder={role === 'farmer' ? 'e.g. Ramesh Patel' : 'e.g. Priya Sharma'}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input-mandi input-with-icon w-full text-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="phone"
                  className="block text-xs font-bold text-soil mb-1.5 font-mono"
                >
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-soil absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="phone"
                    type="tel"
                    required
                    placeholder="10-digit phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="input-mandi input-with-icon w-full text-sm"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-bold text-soil mb-1.5 font-mono"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-soil absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="password"
                  autoComplete="new-password"
                  type="password"
                  required
                  minLength={12}
                  placeholder="At least 12 characters"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="input-mandi input-with-icon w-full text-sm"
                />
              </div>
            </div>

            {/* Location Section */}
            <div className="pt-3 border-t-2 border-soil/20">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="district"
                  className="text-xs font-bold text-soil flex items-center gap-1.5 font-mono"
                >
                  <MapPin className="w-3.5 h-3.5 text-chilli" />
                  <span>Farm / Delivery District</span>
                </label>
                <button
                  type="button"
                  onClick={handleDetectGPS}
                  className="text-[11px] font-bold text-soil hover:underline flex items-center gap-1"
                >
                  <Navigation className="w-3 h-3 text-paddy" />
                  <span>Auto-Detect GPS</span>
                </button>
              </div>

              {geoStatus && <p className="text-[11px] text-paddy font-mono mb-2">{geoStatus}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <select
                    id="district"
                    value={formData.district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    className="input-mandi w-full text-xs font-bold"
                  >
                    {POPULAR_DISTRICTS.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name} ({d.state})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <input
                    id="village"
                    aria-label="Village or town"
                    type="text"
                    placeholder="Village / Taluka (e.g. Junnar, Kapurthala)"
                    value={formData.village}
                    onChange={(e) => setFormData({ ...formData, village: e.target.value })}
                    className="input-mandi w-full text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Extra Farmer Details */}
            {role === 'farmer' && (
              <div className="pt-3 border-t-2 border-soil/20 space-y-3">
                <h4 className="text-xs font-bold uppercase text-soil font-mono">Farm Details</h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="acres" className="block text-[11px] font-bold text-soil mb-1">
                      Farm Land Holding (Acres)
                    </label>
                    <input
                      id="acres"
                      type="number"
                      step="0.5"
                      min="0.5"
                      value={formData.farmSizeAcres}
                      onChange={(e) => setFormData({ ...formData, farmSizeAcres: e.target.value })}
                      className="input-mandi w-full text-xs"
                    />
                  </div>

                  <div>
                    <label htmlFor="method" className="block text-[11px] font-bold text-soil mb-1">
                      Farming Method
                    </label>
                    <select
                      id="method"
                      value={formData.farmingType}
                      onChange={(e) => setFormData({ ...formData, farmingType: e.target.value })}
                      className="input-mandi w-full text-xs font-bold"
                    >
                      <option value="Organic">Organic Certified</option>
                      <option value="Natural">Natural (ZBNF)</option>
                      <option value="Conventional">Conventional</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="crops" className="block text-[11px] font-bold text-soil mb-1">
                    Primary Crops Grown
                  </label>
                  <input
                    id="crops"
                    type="text"
                    placeholder="e.g. Sharbati Wheat, Mustard, Tomato"
                    value={formData.primaryCrops}
                    onChange={(e) => setFormData({ ...formData, primaryCrops: e.target.value })}
                    className="input-mandi w-full text-xs"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-mandi-primary w-full py-3 text-sm font-black mt-4"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-soil" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <>
                  <span>Register on KisanSetu Mandi</span>
                  <ArrowRight className="w-4 h-4 text-soil" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t-2 border-soil/20 text-center">
            <p className="text-xs text-soil font-medium">
              Already have an account?{' '}
              <Link to="/login" className="text-soil font-bold underline hover:text-turmeric-dark">
                Sign In
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
