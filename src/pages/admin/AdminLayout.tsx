import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Boxes,
  ClipboardList,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { EloraLogo } from '../../components/EloraLogo';

const SIDEBAR_ITEMS = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/admin/products', icon: FlaskConical, end: false },
  { label: 'Orders', to: '/admin/orders', icon: ClipboardList, end: false },
  { label: 'Customers', to: '/admin/customers', icon: Users, end: false },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes, end: false },
];

const ROUTE_TITLES: Record<string, string> = {
  '/admin': 'Dashboard Overview',
  '/admin/products': 'Fragrance Catalog',
  '/admin/orders': 'Order Fulfillment',
  '/admin/customers': 'Client Registry',
  '/admin/inventory': 'Inventory Control',
};

export function AdminLayout() {
  const { profile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'Administration';

  const handleLogout = async () => {
    await signOut();
    navigate('/');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#1C1614] text-[#F8F4EC]">
      <div className="px-6 py-6 border-b border-[#C5A46D]/20">
        <Link to="/admin" onClick={() => setMobileMenuOpen(false)}>
          <EloraLogo variant="light" />
        </Link>
        <p className="text-[10px] tracking-[0.24em] uppercase text-[#C5A46D] mt-3">
          Atelier Administration
        </p>
      </div>

      <nav aria-label="Admin navigation" className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 text-xs font-medium tracking-[0.16em] uppercase transition-colors border ${
                  isActive
                    ? 'bg-[#4A101D] text-[#F8F4EC] border-[#C5A46D]/60'
                    : 'text-[#F8F4EC]/75 border-transparent hover:text-[#F8F4EC] hover:bg-[#F8F4EC]/5'
                }`
              }
            >
              <Icon className="w-4 h-4 text-[#C5A46D] shrink-0" strokeWidth={1.6} />
              <span className="whitespace-nowrap">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="px-4 py-5 border-t border-[#C5A46D]/20 space-y-1.5">
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-3 px-4 py-3 text-xs font-medium tracking-[0.16em] uppercase text-[#F8F4EC]/80 hover:text-[#C5A46D] hover:bg-[#F8F4EC]/5 transition-colors"
        >
          <Store className="w-4 h-4 text-[#C5A46D] shrink-0" strokeWidth={1.6} />
          <span className="whitespace-nowrap">Back to Store</span>
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 text-xs font-medium tracking-[0.16em] uppercase text-[#F8F4EC]/75 hover:text-[#F8F4EC] hover:bg-[#4A101D]/60 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-[#C5A46D] shrink-0" strokeWidth={1.6} />
          <span className="whitespace-nowrap">Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F4EC] text-[#1C1614]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#C5A46D]/25 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Sidebar */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 lg:hidden bg-[#1C1614]/65 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 max-w-[85vw] h-full relative"
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close admin sidebar"
                className="absolute top-4 right-4 z-10 w-9 h-9 flex items-center justify-center text-[#F8F4EC]/80 hover:text-[#F8F4EC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <SidebarContent />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-[#F8F4EC]/95 backdrop-blur-md border-b border-[#1C1614]/10 h-16 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden w-10 h-10 -ml-2 flex items-center justify-center text-[#1C1614] hover:text-[#4A101D] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs tracking-[0.14em] uppercase truncate">
              <span className="text-[#1C1614]/50 hidden sm:inline">Maison ÉLORA</span>
              <span className="text-[#C5A46D] hidden sm:inline">/</span>
              <span className="text-[#4A101D] font-medium truncate">{pageTitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-medium text-[#1C1614] truncate max-w-[180px]">
                {profile?.full_name || 'Administrator'}
              </p>
              <p className="text-[11px] text-[#1C1614]/55 truncate max-w-[180px]">
                {user?.email}
              </p>
            </div>
            <Link
              to="/"
              className="px-3.5 py-2 border border-[#1C1614]/20 text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614] hover:bg-[#4A101D] hover:text-[#F8F4EC] hover:border-[#4A101D] transition-colors whitespace-nowrap"
            >
              View Storefront
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
