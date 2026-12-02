import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatPKR, sanitizeImageUrl } from '../lib/format';
import { LuxuryImage } from './LuxuryImage';

export function CartDrawer() {
  const navigate = useNavigate();
  const { user, isConfigured } = useAuth();
  const {
    items,
    loading,
    mutatingId,
    isDrawerOpen,
    subtotal,
    totalItems,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isDrawerOpen, closeDrawer]);

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#1C1614]/60 backdrop-blur-xs"
          onClick={closeDrawer}
          role="dialog"
          aria-modal="true"
          aria-label="Shopping bag"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-[#F8F4EC] text-[#1C1614] flex flex-col border-l border-[#C5A46D]/35"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-[#1C1614]/10 flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl font-medium text-[#1C1614]">
                  Your Bag
                </h2>
                <p className="text-xs text-[#1C1614]/60 tabular-nums mt-0.5">
                  {totalItems} {totalItems === 1 ? 'creation' : 'creations'} selected
                </p>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close shopping bag"
                className="w-10 h-10 flex items-center justify-center text-[#1C1614] hover:text-[#4A101D] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {!isConfigured ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <ShoppingBag className="w-8 h-8 text-[#C5A46D] mb-4" strokeWidth={1.3} />
                  <h3 className="font-serif text-2xl mb-2">Supabase Not Connected</h3>
                  <p className="text-sm text-[#1C1614]/70 mb-6 leading-relaxed">
                    Configure <code className="text-xs bg-[#E8DCCB] px-1.5 py-0.5">VITE_SUPABASE_URL</code> and{' '}
                    <code className="text-xs bg-[#E8DCCB] px-1.5 py-0.5">VITE_SUPABASE_ANON_KEY</code> to persist bags and process orders.
                  </p>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="px-6 py-3 bg-[#4A101D] text-[#F8F4EC] text-xs tracking-[0.18em] uppercase cursor-pointer"
                  >
                    Continue Browsing
                  </button>
                </div>
              ) : !user ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <ShoppingBag className="w-9 h-9 text-[#C5A46D] mb-4" strokeWidth={1.3} />
                  <h3 className="font-serif text-2xl mb-2">
                    Sign In to Your Private Bag
                  </h3>
                  <p className="text-sm text-[#1C1614]/70 mb-6 leading-relaxed">
                    Your selected fragrances are securely saved to your ÉLORA client profile across sessions.
                  </p>
                  <div className="flex flex-col w-full gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        closeDrawer();
                        navigate('/login');
                      }}
                      className="w-full py-3.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#1C1614] transition-colors cursor-pointer"
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        closeDrawer();
                        navigate('/register');
                      }}
                      className="w-full py-3.5 border border-[#1C1614]/25 text-[#1C1614] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#E8DCCB]/50 transition-colors cursor-pointer"
                    >
                      Create Account
                    </button>
                  </div>
                </div>
              ) : loading && items.length === 0 ? (
                <div className="space-y-4">
                  {[1, 2].map((n) => (
                    <div
                      key={n}
                      className="flex gap-4 py-4 border-b border-[#1C1614]/10 animate-pulse"
                    >
                      <div className="w-20 h-20 bg-[#E8DCCB]" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-[#E8DCCB] w-2/3" />
                        <div className="h-3 bg-[#E8DCCB] w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4">
                  <ShoppingBag className="w-9 h-9 text-[#C5A46D] mb-4" strokeWidth={1.3} />
                  <h3 className="font-serif text-2xl mb-2">Your Bag is Empty</h3>
                  <p className="text-sm text-[#1C1614]/65 mb-6 leading-relaxed">
                    Explore our collection of small-batch fragrances crafted to linger effortlessly.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      navigate('/shop');
                    }}
                    className="px-7 py-3.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#1C1614] transition-colors cursor-pointer"
                  >
                    Discover the Collection
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#1C1614]/10">
                  {items.map((item) => {
                    const busy = mutatingId === item.id;
                    return (
                      <li key={item.id} className="py-5 flex gap-4">
                        <Link
                          to={`/product/${item.product.slug}`}
                          onClick={closeDrawer}
                          className="w-24 h-20 bg-[#E8DCCB]/40 shrink-0 overflow-hidden"
                        >
                          <LuxuryImage
                            src={sanitizeImageUrl(item.product.image_url)}
                            alt={item.product.name}
                            fallbackLabel={item.product.name}
                            className="w-full h-full object-cover"
                          />
                        </Link>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                to={`/product/${item.product.slug}`}
                                onClick={closeDrawer}
                                className="font-serif text-lg font-medium text-[#1C1614] hover:text-[#4A101D] truncate block"
                              >
                                {item.product.name}
                              </Link>
                              <p className="text-[11px] text-[#1C1614]/60">
                                {item.product.bottle_size}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => removeItem(item.id)}
                              aria-label={`Remove ${item.product.name}`}
                              className="p-1.5 text-[#1C1614]/45 hover:text-[#4A101D] transition-colors cursor-pointer disabled:opacity-40"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-3 mt-3">
                            <div className="inline-flex items-center border border-[#1C1614]/20">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                aria-label={`Decrease quantity of ${item.product.name}`}
                                className="w-8 h-8 flex items-center justify-center hover:bg-[#E8DCCB]/50 cursor-pointer disabled:opacity-40"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center text-xs font-medium tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={busy || item.quantity >= item.product.stock}
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                aria-label={`Increase quantity of ${item.product.name}`}
                                className="w-8 h-8 flex items-center justify-center hover:bg-[#E8DCCB]/50 cursor-pointer disabled:opacity-40"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <span className="text-sm font-medium text-[#1C1614] tabular-nums">
                              {formatPKR(item.product.price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Footer */}
            {user && items.length > 0 && (
              <div className="p-6 border-t border-[#1C1614]/10 bg-[#E8DCCB]/25 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="uppercase tracking-[0.16em] text-xs text-[#1C1614]/70">
                    Subtotal
                  </span>
                  <span className="font-serif text-2xl font-medium text-[#1C1614] tabular-nums">
                    {formatPKR(subtotal)}
                  </span>
                </div>
                <p className="text-xs text-[#1C1614]/60">
                  Complimentary ÉLORA gift box &amp; Cash on Delivery available at checkout.
                </p>

                <div className="flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      navigate('/checkout');
                    }}
                    className="w-full py-3.5 px-6 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase inline-flex items-center justify-center gap-2 hover:bg-[#1C1614] transition-colors cursor-pointer"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      navigate('/shop');
                    }}
                    className="w-full py-3 px-6 border border-[#1C1614]/25 text-[#1C1614] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#E8DCCB]/50 transition-colors cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
