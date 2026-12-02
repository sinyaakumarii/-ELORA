import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { SupabaseSetupNotice } from './SupabaseSetupNotice';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, isConfigured } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return (
      <div className="bg-[#F8F4EC] min-h-[70vh] py-20 px-4">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-[#F8F4EC] min-h-[70vh] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#C5A46D] border-t-[#4A101D] rounded-full animate-spin mx-auto" />
          <p className="text-xs tracking-[0.2em] uppercase text-[#1C1614]/60">
            Verifying Session
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}
