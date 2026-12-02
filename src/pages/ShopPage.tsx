import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import type { Product } from '../types/database';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { SupabaseSetupNotice } from '../components/SupabaseSetupNotice';

const CATEGORIES = ['All', 'Men', 'Women', 'Unisex', 'Luxury & Gift'] as const;
const FAMILIES = [
  'All',
  'Oud & Woods',
  'Floral Bouquet',
  'Amber & Resin',
  'Fresh Citrus & Musk',
] as const;

type PriceBand = 'all' | 'under-3500' | '3500-5000' | 'above-5000';
type SortOption = 'newest' | 'price-asc' | 'price-desc' | 'featured';

export function ShopPage() {
  const { products, loading, error, isConfigured } = useCatalog();
  const [searchParams, setSearchParams] = useSearchParams();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const activeCategory = searchParams.get('category') || 'All';
  const activeFamily = searchParams.get('family') || 'All';
  const searchQuery = searchParams.get('q') || '';
  const priceBand = (searchParams.get('price') as PriceBand) || 'all';
  const sortBy = (searchParams.get('sort') as SortOption) || 'newest';

  const updateParam = (key: string, value: string, defaultVal = '') => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === defaultVal) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

  const resetAllFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const list = products.filter((p) => {
      if (activeCategory !== 'All' && p.category !== activeCategory) {
        return false;
      }
      if (activeFamily !== 'All' && p.fragrance_family !== activeFamily) {
        return false;
      }
      if (priceBand === 'under-3500' && p.price >= 3500) {
        return false;
      }
      if (priceBand === '3500-5000' && (p.price < 3500 || p.price > 5000)) {
        return false;
      }
      if (priceBand === 'above-5000' && p.price <= 5000) {
        return false;
      }
      if (query) {
        const haystack = [
          p.name,
          p.description,
          p.category,
          p.fragrance_family,
          p.top_notes,
          p.middle_notes,
          p.base_notes,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'featured') {
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    } else {
      sorted.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }
    return sorted;
  }, [products, activeCategory, activeFamily, priceBand, searchQuery, sortBy]);

  const hasActiveFilters =
    activeCategory !== 'All' ||
    activeFamily !== 'All' ||
    priceBand !== 'all' ||
    searchQuery.trim() !== '';

  return (
    <div className="bg-[#F8F4EC] min-h-screen py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="pb-10 border-b border-[#1C1614]/10 mb-10">
          <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
            Maison ÉLORA Archive
          </p>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#1C1614]">
              {activeCategory === 'All'
                ? 'The Fragrance Collection'
                : activeCategory === 'Luxury & Gift'
                ? 'Luxury & Gift Collection'
                : `${activeCategory}'s Collection`}
            </h1>
            {isConfigured && !loading && (
              <p className="text-xs tracking-[0.14em] uppercase text-[#1C1614]/60 tabular-nums">
                Showing {filteredProducts.length} of {products.length} fragrances
              </p>
            )}
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="space-y-6 mb-12">
          {/* Category Tabs + Search Input */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 border border-[#1C1614]/15 bg-[#E8DCCB]/30 p-1">
              {CATEGORIES.map((category) => {
                const selected = activeCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => updateParam('category', category, 'All')}
                    className={`px-4 py-2 text-xs font-medium tracking-[0.14em] uppercase transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-[#4A101D] text-[#F8F4EC]'
                        : 'text-[#1C1614]/75 hover:text-[#1C1614] hover:bg-[#F8F4EC]/60'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-80">
              <Search
                className="w-4 h-4 text-[#1C1614]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => updateParam('q', e.target.value)}
                placeholder="Search by name or note..."
                aria-label="Search fragrances"
                className="w-full pl-10 pr-9 py-2.5 bg-white/70 border border-[#1C1614]/15 text-sm text-[#1C1614] placeholder:text-[#1C1614]/45 focus:outline-none focus:border-[#4A101D]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => updateParam('q', '')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#1C1614]/50 hover:text-[#1C1614] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Secondary Filters: Family, Price, Sort */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#1C1614]/10">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 text-xs text-[#1C1614]/65">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#4A101D]" />
                <span className="uppercase tracking-[0.14em]">Refine:</span>
              </div>

              <select
                aria-label="Filter by scent family"
                value={activeFamily}
                onChange={(e) => updateParam('family', e.target.value, 'All')}
                className="bg-white/70 border border-[#1C1614]/15 px-3 py-2 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
              >
                {FAMILIES.map((fam) => (
                  <option key={fam} value={fam}>
                    {fam === 'All' ? 'All Scent Families' : fam}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by price range"
                value={priceBand}
                onChange={(e) => updateParam('price', e.target.value, 'all')}
                className="bg-white/70 border border-[#1C1614]/15 px-3 py-2 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
              >
                <option value="all">All Prices</option>
                <option value="under-3500">Under Rs. 3,500</option>
                <option value="3500-5000">Rs. 3,500 – Rs. 5,000</option>
                <option value="above-5000">Above Rs. 5,000</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs tracking-[0.14em] uppercase text-[#4A101D] underline underline-offset-4 hover:text-[#1C1614] cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="shop-sort"
                className="text-xs uppercase tracking-[0.14em] text-[#1C1614]/60 whitespace-nowrap"
              >
                Sort by
              </label>
              <select
                id="shop-sort"
                value={sortBy}
                onChange={(e) => updateParam('sort', e.target.value, 'newest')}
                className="bg-white/70 border border-[#1C1614]/15 px-3 py-2 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
              >
                <option value="newest">Newest Arrivals</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="featured">Featured First</option>
              </select>
            </div>
          </div>
        </div>

        {/* Catalog Grid / States */}
        {!isConfigured ? (
          <SupabaseSetupNotice />
        ) : error ? (
          <div className="border border-[#4A101D]/30 bg-[#4A101D]/5 p-8 text-center max-w-xl mx-auto">
            <h2 className="font-serif text-2xl text-[#4A101D] mb-2">
              Unable to Load Catalog
            </h2>
            <p className="text-sm text-[#1C1614]/75">{error}</p>
          </div>
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="bg-[#E8DCCB]/30 border border-[#1C1614]/10 h-[430px] animate-pulse"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="border border-[#1C1614]/10 bg-[#E8DCCB]/25 py-16 px-6 text-center max-w-xl mx-auto">
            <h2 className="font-serif text-3xl text-[#1C1614] mb-3">
              No Fragrances Match Your Selection
            </h2>
            <p className="text-sm text-[#1C1614]/70 mb-7 leading-relaxed">
              Try broadening your search terms or clearing the active category and price filters to view the full archive.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="px-7 py-3.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#1C1614] transition-colors cursor-pointer"
            >
              Show All Fragrances
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onQuickView={setQuickViewProduct}
              />
            ))}
          </div>
        )}
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
