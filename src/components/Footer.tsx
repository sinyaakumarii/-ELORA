import { Link } from 'react-router-dom';
import { EloraLogo } from './EloraLogo';

export function Footer() {
  return (
    <footer className="bg-[#4A101D] text-[#F8F4EC] border-t border-[#C5A46D]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-14 border-b border-[#F8F4EC]/15">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-5">
            <EloraLogo variant="light" showTagline />
            <p className="text-sm text-[#F8F4EC]/80 leading-relaxed max-w-sm pt-2">
              ÉLORA crafts small-batch extraits and eaux de parfum from rare botanicals, aged agarwood, and luminous citrus accords—composed to leave an unforgettable impression.
            </p>
            <p className="text-xs tracking-[0.18em] uppercase text-[#C5A46D]">
              Lahore · Karachi · Islamabad
            </p>
          </div>

          {/* Collections */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-xs font-medium tracking-[0.2em] uppercase text-[#C5A46D]">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F8F4EC]/80">
              <li>
                <Link to="/shop" className="hover:text-[#C5A46D] transition-colors">
                  All Fragrances
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Men" className="hover:text-[#C5A46D] transition-colors">
                  Men&apos;s Collection
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Women" className="hover:text-[#C5A46D] transition-colors">
                  Women&apos;s Collection
                </Link>
              </li>
              <li>
                <Link to="/shop?category=Unisex" className="hover:text-[#C5A46D] transition-colors">
                  Unisex Collection
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?category=Luxury+%26+Gift"
                  className="hover:text-[#C5A46D] transition-colors"
                >
                  Luxury &amp; Gift Sets
                </Link>
              </li>
            </ul>
          </div>

          {/* Maison */}
          <div className="md:col-span-2 space-y-4">
            <h3 className="text-xs font-medium tracking-[0.2em] uppercase text-[#C5A46D]">
              Maison ÉLORA
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F8F4EC]/80">
              <li>
                <Link to="/#our-story" className="hover:text-[#C5A46D] transition-colors">
                  Our Story
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?family=Oud+%26+Woods"
                  className="hover:text-[#C5A46D] transition-colors"
                >
                  Oud &amp; Woods
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?family=Floral+Bouquet"
                  className="hover:text-[#C5A46D] transition-colors"
                >
                  Floral Bouquet
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?family=Amber+%26+Resin"
                  className="hover:text-[#C5A46D] transition-colors"
                >
                  Amber &amp; Resin
                </Link>
              </li>
              <li>
                <Link
                  to="/shop?family=Fresh+Citrus+%26+Musk"
                  className="hover:text-[#C5A46D] transition-colors"
                >
                  Fresh Citrus &amp; Musk
                </Link>
              </li>
            </ul>
          </div>

          {/* Client Services */}
          <div className="md:col-span-3 space-y-4">
            <h3 className="text-xs font-medium tracking-[0.2em] uppercase text-[#C5A46D]">
              Client Services
            </h3>
            <ul className="space-y-2.5 text-sm text-[#F8F4EC]/80">
              <li>
                <Link to="/account" className="hover:text-[#C5A46D] transition-colors">
                  My Account
                </Link>
              </li>
              <li>
                <Link to="/orders" className="hover:text-[#C5A46D] transition-colors">
                  Order History
                </Link>
              </li>
              <li>
                <Link to="/checkout" className="hover:text-[#C5A46D] transition-colors">
                  Checkout
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#C5A46D] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-[#C5A46D] transition-colors">
                  Create Profile
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F8F4EC]/65">
          <p>&copy; {new Date().getFullYear()} ÉLORA Parfums. All rights reserved.</p>
          <p className="tracking-[0.14em] uppercase text-[#C5A46D]/90">
            The Art of Fragrance
          </p>
        </div>
      </div>
    </footer>
  );
}
