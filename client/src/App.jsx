import { sandbox } from './api/client';
import { MarketProvider } from './components/Market';
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileBottomBar from './components/MobileBottomBar';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';

// Pages
import LandingPage from './pages/LandingPage';
const LoginPage = React.lazy(() => import('./pages/LoginPage'));
const RegisterPage = React.lazy(() => import('./pages/RegisterPage'));
const ListingsPage = React.lazy(() => import('./pages/ListingsPage'));
const ListingDetailPage = React.lazy(() => import('./pages/ListingDetailPage'));
const FarmerDashboard = React.lazy(() => import('./pages/FarmerDashboard'));
const ShoppingPage = React.lazy(() => import('./pages/ShoppingPage'));
const BuyerDashboard = React.lazy(() => import('./pages/BuyerDashboard'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <BrowserRouter basename={sandbox ? '/payment-test' : '/'}>
          {sandbox && (
            <div
              style={{ background: '#ffefbb', color: '#382408', padding: 10, textAlign: 'center' }}
            >
              Payment sandbox · Test accounts and test cards only · No real delivery ·{' '}
              <a href="/">Exit</a>
            </div>
          )}
          <MarketProvider>
            <ScrollToTop />
            <div className="flex flex-col min-h-screen bg-paper text-soil">
              <Navbar />
              <main id="main-content" className="flex-grow pb-16 md:pb-0">
                <React.Suspense
                  fallback={
                    <div role="status" className="notice">
                      Loading…
                    </div>
                  }
                >
                  <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/listings" element={<ListingsPage />} />
                    <Route path="/listings/:id" element={<ListingDetailPage />} />

                    {['basket', 'wishlist', 'checkout', 'addresses'].map((page) => (
                      <Route
                        key={page}
                        path={'/' + page}
                        element={<ShoppingPage key={page} page={page} />}
                      />
                    ))}
                    {/* Farmer Only Protected Routes */}
                    <Route
                      path="/farmer/dashboard"
                      element={
                        <ProtectedRoute allowedRoles={['farmer']}>
                          <FarmerDashboard />
                        </ProtectedRoute>
                      }
                    />

                    {/* Buyer Protected Routes */}
                    <Route
                      path="/buyer/dashboard"
                      element={
                        <ProtectedRoute allowedRoles={['buyer', 'consumer']}>
                          <BuyerDashboard />
                        </ProtectedRoute>
                      }
                    />

                    {/* Admin Only Protected Routes */}
                    <Route
                      path="/admin/dashboard"
                      element={
                        <ProtectedRoute allowedRoles={['admin']}>
                          <AdminDashboard />
                        </ProtectedRoute>
                      }
                    />

                    {/* Fallback */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </React.Suspense>
              </main>
              <Footer />
              <MobileBottomBar />
            </div>
          </MarketProvider>
        </BrowserRouter>
      </LanguageProvider>
    </AuthProvider>
  );
}
