import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Package, Shield, ShoppingBag, User } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatOrderDate } from '../lib/format';

export function AccountPage() {
  const { user, profile, isAdmin, signOut, refreshProfile } = useAuth();
  const { totalItems, openDrawer } = useCart();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (profile?.full_name) {
      setFullName(profile.full_name);
    }
  }, [profile?.full_name]);

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;
    const clean = fullName.trim();
    if (clean.length < 2) {
      setFeedback({ type: 'error', text: 'Name must be at least 2 characters.' });
      return;
    }

    setSaving(true);
    setFeedback(null);

    const { error } = await supabase
      .from('profiles')
      .upsert({ id: user.id, full_name: clean }, { onConflict: 'id' });

    setSaving(false);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }

    await refreshProfile();
    setFeedback({ type: 'success', text: 'Your profile has been updated.' });
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <div className="bg-[#F8F4EC] min-h-[82vh] py-12 md:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-8 border-b border-[#1C1614]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
              Client Sanctuary
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#1C1614]">
              {profile?.full_name || 'Your ÉLORA Profile'}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#1C1614]/25 text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614] hover:bg-[#4A101D] hover:text-[#F8F4EC] hover:border-[#4A101D] transition-colors self-start sm:self-auto cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Profile Form */}
          <div className="lg:col-span-7 border border-[#1C1614]/10 bg-white/50 p-6 sm:p-8">
            <div className="flex items-center gap-3 mb-6">
              <User className="w-5 h-5 text-[#4A101D]" strokeWidth={1.5} />
              <h2 className="font-serif text-2xl font-medium text-[#1C1614]">
                Personal Details
              </h2>
            </div>

            {feedback && (
              <div
                role="status"
                className={`mb-6 px-4 py-3 text-xs border ${
                  feedback.type === 'success'
                    ? 'border-[#C5A46D] bg-[#E8DCCB]/40 text-[#1C1614]'
                    : 'border-[#4A101D]/40 bg-[#4A101D]/5 text-[#4A101D]'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <form onSubmit={handleProfileSave} className="space-y-5">
              <div>
                <label
                  htmlFor="account-name"
                  className="block text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-2"
                >
                  Full Name
                </label>
                <input
                  id="account-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-3 bg-[#F8F4EC] border border-[#1C1614]/20 text-sm text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email ?? ''}
                  className="w-full px-4 py-3 bg-[#E8DCCB]/35 border border-[#1C1614]/15 text-sm text-[#1C1614]/65 cursor-not-allowed"
                />
              </div>

              {profile?.created_at && (
                <p className="text-xs text-[#1C1614]/60">
                  Member since {formatOrderDate(profile.created_at)}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="px-7 py-3 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#1C1614] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>

          {/* Quick Actions */}
          <div className="lg:col-span-5 space-y-5">
            {isAdmin && (
              <Link
                to="/admin"
                className="block border border-[#C5A46D] bg-[#1C1614] text-[#F8F4EC] p-6 hover:bg-[#4A101D] transition-colors group"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">
                      Authorized Administrator
                    </p>
                    <h3 className="font-serif text-2xl text-[#F8F4EC]">
                      Admin Dashboard
                    </h3>
                    <p className="text-sm text-[#F8F4EC]/75">
                      Manage fragrances, inventory, customer orders, and house analytics.
                    </p>
                  </div>
                  <Shield className="w-5 h-5 text-[#C5A46D] shrink-0" strokeWidth={1.5} />
                </div>
              </Link>
            )}

            <Link
              to="/orders"
              className="block border border-[#1C1614]/10 bg-white/50 p-6 hover:border-[#4A101D] transition-colors group"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <h3 className="font-serif text-2xl text-[#1C1614] group-hover:text-[#4A101D] transition-colors">
                    My Orders
                  </h3>
                  <p className="text-sm text-[#1C1614]/70">
                    Review past acquisitions, order statuses, and itemized receipts.
                  </p>
                </div>
                <Package className="w-5 h-5 text-[#4A101D] shrink-0" strokeWidth={1.5} />
              </div>
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              className="w-full text-left border border-[#1C1614]/10 bg-white/50 p-6 hover:border-[#4A101D] transition-colors group cursor-pointer"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <h3 className="font-serif text-2xl text-[#1C1614] group-hover:text-[#4A101D] transition-colors">
                    Shopping Bag ({totalItems})
                  </h3>
                  <p className="text-sm text-[#1C1614]/70">
                    Open your saved fragrances or proceed to Cash on Delivery checkout.
                  </p>
                </div>
                <ShoppingBag className="w-5 h-5 text-[#4A101D] shrink-0" strokeWidth={1.5} />
              </div>
            </button>

            <Link
              to="/shop"
              className="block border border-[#C5A46D]/40 bg-[#4A101D] text-[#F8F4EC] p-6 hover:bg-[#1C1614] transition-colors"
            >
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D] mb-1">
                Maison ÉLORA
              </p>
              <p className="font-serif text-2xl">Explore the Fragrance Archive</p>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
