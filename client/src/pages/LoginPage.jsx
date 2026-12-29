import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Sprout, Lock, User, ArrowRight, Loader2, AlertCircle } from 'lucide-react';

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const redirectUser = (userRole) => {
    const from = location.state?.from?.pathname;
    if (from) {
      navigate(from, { replace: true });
      return;
    }
    if (userRole === 'farmer') navigate('/farmer/dashboard');
    else if (userRole === 'admin') navigate('/admin/dashboard');
    else navigate('/buyer/dashboard');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(identifier, password);
      if (res.success) {
        redirectUser(res.user.role);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-md bg-turmeric border-2 border-soil flex items-center justify-center mx-auto shadow-hard-sm">
            <Sprout className="w-7 h-7 text-soil" strokeWidth={2.5} />
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-black text-soil">
            Welcome back
          </h2>
          <p className="text-xs text-soil-muted font-medium">
            Manage your produce and track orders.
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-chalk border-3 border-soil rounded-md p-6 sm:p-8 space-y-6 shadow-hard-lg">
          {error && (
            <div role="alert" className="p-3 rounded bg-chilli-light border-2 border-chilli text-chilli text-xs flex items-center gap-2 font-bold">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-xs font-bold text-soil mb-1.5 font-mono">
                Username or Phone Number
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-soil absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input id="username" autoComplete="username"
                  type="text"
                  required
                  placeholder="Username or phone"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="input-mandi input-with-icon w-full text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold text-soil mb-1.5 font-mono">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-soil absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input id="password" autoComplete="current-password"
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-mandi input-with-icon w-full text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-mandi-primary w-full py-3 text-sm font-black mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-soil" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Mandi</span>
                  <ArrowRight className="w-4 h-4 text-soil" />
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t-2 border-soil/20 text-center">
            <p className="text-xs text-soil font-medium">
              New to the platform?{' '}
              <Link to="/register" state={location.state} className="text-soil font-bold underline hover:text-turmeric-dark">
                Create a Free Account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
