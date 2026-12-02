import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SupabaseSetupNotice } from './SupabaseSetupNotice';

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading, adminLoading, isConfigured } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return (
      <div className="bg-[#F8F4EC] min-h-screen py-20 px-4">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (loading || adminLoading) {
    return (
      <div className="bg-[#F8F4EC] min-h-screen flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#C5A46D] border-t-[#4A101D] rounded-full animate-spin mx-auto" />
          <p className="text-xs tracking-[0.2em] uppercase text-[#1C1614]/65">
            Verifying Administrator Access
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!isAdmin) {
    return (
      <div className="bg-[#F8F4EC] min-h-screen flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full border border-[#1C1614]/15 bg-white/60 p-8 sm:p-10 text-center space-y-5">
          <div className="w-12 h-12 mx-auto flex items-center justify-center bg-[#4A101D] text-[#F8F4EC]">
            <Lock className="w-5 h-5" />
          </div>
          <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D]">
            Restricted Access
          </p>
          <h1 className="font-serif text-3xl text-[#1C1614]">
            Administrator Privileges Required
          </h1>
          <p className="text-sm text-[#1C1614]/70 leading-relaxed">
            Your signed-in account does not hold administrator authorization in Maison ÉLORA. Please return to the storefront or sign in with an authorized administrator profile.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to="/"
              className="flex-1 py-3 px-5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#1C1614] transition-colors"
            >
              Return to Store
            </Link>
            <Link
              to="/account"
              className="flex-1 py-3 px-5 border border-[#1C1614]/25 text-[#1C1614] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#E8DCCB]/40 transition-colors"
            >
              My Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
