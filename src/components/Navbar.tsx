import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { EloraLogo } from './EloraLogo';

const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Shop', to: '/shop' },
  { label: 'Men', to: '/shop?category=Men' },
  { label: 'Women', to: '/shop?category=Women' },
  { label: 'Unisex', to: '/shop?category=Unisex' },
  { label: 'Collections', to: '/shop?category=Luxury+%26+Gift' },
  { label: 'Our Story', to: '/#our-story' },
];

export function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { totalItems, openDrawer } = useCart();

  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    if (trimmed) {
      navigate(`/shop?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/shop');
    }
  };

  const handleNavClick = (to: string) => {
    setMobileOpen(false);
    if (to === '/#our-story') {
      if (location.pathname === '/') {
        const target = document.getElementById('our-story');
        target?.scrollIntoView({ behavior: 'smooth' });
      } else {
        navigate('/');
        window.setTimeout(() => {
          document.getElementById('our-story')?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      }
    }
  };

  const isLinkActive = (to: string) => {
    if (to === '/') return location.pathname === '/' && !location.hash;
    if (to === '/shop') return location.pathname === '/shop' && !location.search;
    if (to.includes('?')) {
      const [path, query] = to.split('?');
      return location.pathname === path && location.search === `?${query}`;
    }
    return false;
  };

  return (
    <header className="sticky top-0 z-40">
      {showAnnouncement && (
        <div className="bg-[#4A101D] text-[#F8F4EC] h-9 px-4 flex items-center justify-center relative border-b border-[#C5A46D]/25">
          <p className="text-[11px] sm:text-xs tracking-[0.18em] uppercase text-center truncate pr-8">
            <span className="text-[#C5A46D] mr-2">Maison ÉLORA</span>
            Complimentary gift presentation &amp; Cash on Delivery across Pakistan
          </p>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#F8F4EC]/75 hover:text-[#F8F4EC] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="bg-[#F8F4EC]/95 backdrop-blur-md border-b border-[#1C1614]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-6">
          {/* Left: Mobile Trigger + Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-11 h-11 -ml-2 flex items-center justify-center text-[#1C1614] hover:text-[#4A101D] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="whitespace-nowrap shrink-0">
              <EloraLogo variant="dark" />
            </Link>
          </div>

          {/* Center: Desktop Single-Line Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7"
          >
            {NAV_LINKS.map((item) => {
              const active = isLinkActive(item.to);
              if (item.to === '/#our-story') {
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => handleNavClick(item.to)}
                    className="relative py-2 text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/80 hover:text-[#4A101D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {item.label}
                  </button>
                );
              }
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className={`relative py-2 text-xs font-medium tracking-[0.16em] uppercase transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#4A101D]'
                      : 'text-[#1C1614]/80 hover:text-[#4A101D]'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#C5A46D]" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right: Search, Account & Bag */}
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search fragrances"
              className="w-10 h-10 flex items-center justify-center text-[#1C1614] hover:text-[#4A101D] transition-colors cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" strokeWidth={1.6} />
            </button>

            <Link
              to={user ? '/account' : '/login'}
              aria-label={user ? 'My account' : 'Sign in'}
              className="w-10 h-10 flex items-center justify-center text-[#1C1614] hover:text-[#4A101D] transition-colors relative"
            >
              <User className="w-[18px] h-[18px]" strokeWidth={1.6} />
              {user && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 right-2 w-1.5 h-1.5 bg-[#C5A46D]"
                />
              )}
            </Link>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Shopping bag with ${totalItems} item${totalItems === 1 ? '' : 's'}`}
              className="inline-flex items-center gap-2 h-10 px-2.5 text-[#1C1614] hover:text-[#4A101D] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-[18px] h-[18px]" strokeWidth={1.6} />
              <span className="text-xs font-medium tabular-nums tracking-wider">
                ({totalItems})
              </span>
            </button>
          </div>
        </div>

        {/* Expandable Search Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="border-t border-[#1C1614]/10 bg-[#F8F4EC]"
            >
              <form
                onSubmit={handleSearchSubmit}
                className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-3"
              >
                <Search className="w-4 h-4 text-[#1C1614]/50 shrink-0" />
                <input
                  type="search"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search fragrances, notes, or collections (e.g. Oud, Rose, Amber)..."
                  className="flex-1 bg-transparent text-sm text-[#1C1614] placeholder:text-[#1C1614]/45 focus:outline-none py-1.5"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#1C1614] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  aria-label="Close search"
                  className="w-9 h-9 flex items-center justify-center text-[#1C1614]/60 hover:text-[#1C1614] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 lg:hidden bg-[#1C1614]/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-80 max-w-[85vw] h-full bg-[#F8F4EC] text-[#1C1614] flex flex-col border-r border-[#C5A46D]/30"
            >
              <div className="flex items-center justify-between px-6 h-16 border-b border-[#1C1614]/10">
                <EloraLogo variant="dark" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-11 h-11 -mr-2 flex items-center justify-center text-[#1C1614] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="flex-1 overflow-y-auto px-6 py-8 space-y-1">
                {NAV_LINKS.map((item) =>
                  item.to === '/#our-story' ? (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleNavClick(item.to)}
                      className="w-full text-left py-3.5 text-sm tracking-[0.18em] uppercase text-[#1C1614] hover:text-[#4A101D] border-b border-[#1C1614]/10 cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ) : (
                    <Link
                      key={item.label}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className="block py-3.5 text-sm tracking-[0.18em] uppercase text-[#1C1614] hover:text-[#4A101D] border-b border-[#1C1614]/10"
                    >
                      {item.label}
                    </Link>
                  )
                )}

                <div className="pt-6 space-y-3">
                  <Link
                    to={user ? '/account' : '/login'}
                    onClick={() => setMobileOpen(false)}
                    className="block w-full py-3 px-4 text-center border border-[#1C1614]/20 text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#E8DCCB]/50"
                  >
                    {user ? 'My Account & Orders' : 'Sign In / Register'}
                  </Link>
                </div>
              </nav>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
