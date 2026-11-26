import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ShieldAlert, Loader2 } from 'lucide-react';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-[#3E6B2E] animate-spin" />
        <p className="text-sm font-bold text-[#4E3C2D]">Verifying session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-[#FDFBF7] border-3 border-[#2A1F16] rounded-md text-center shadow-hard">
        <div className="w-12 h-12 rounded-full bg-[#E9A319]/20 flex items-center justify-center text-[#2A1F16] mx-auto mb-4 border-2 border-[#2A1F16]">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h2 className="font-display text-2xl font-black text-[#2A1F16] mb-2">Access Restricted</h2>
        <p className="text-sm text-[#4E3C2D] mb-6 font-medium">
          This section is restricted to <span className="font-bold text-[#C23B22]">{allowedRoles.join(' / ')}</span> accounts. Your current role is <span className="font-bold text-[#3E6B2E]">{user.role}</span>.
        </p>
        <a href="/" className="btn-mandi-primary text-xs w-full py-2.5 inline-block text-center font-bold shadow-hard-sm">
          Return to Marketplace
        </a>
      </div>
    );
  }

  return children;
}
