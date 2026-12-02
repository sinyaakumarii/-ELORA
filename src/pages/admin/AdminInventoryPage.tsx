import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Minus,
  PackageX,
  Plus,
  Search,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCatalog } from '../../context/CatalogContext';
import type { Product, ProductCategory } from '../../types/database';
import { sanitizeImageUrl } from '../../lib/format';
import { LuxuryImage } from '../../components/LuxuryImage';

const CATEGORIES: Array<'All' | ProductCategory> = [
  'All',
  'Men',
  'Women',
  'Unisex',
  'Luxury & Gift',
];

type StockFilter = 'all' | 'low' | 'out' | 'healthy';

export function AdminInventoryPage() {
  const { refreshProducts: refreshStoreCatalog } = useCatalog();
  const [products, setProducts] = useState<Product[]>([]);
  const [draftStock, setDraftStock] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadInventory = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('archived', false)
      .order('stock', { ascending: true });

    if (error) {
      setNotice({ type: 'error', text: error.message });
    } else {
      const list = (data ?? []) as Product[];
      setProducts(list);
      const nextDraft: Record<string, string> = {};
      list.forEach((p) => {
        nextDraft[p.id] = String(p.stock);
      });
      setDraftStock(nextDraft);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  const persistStock = async (product: Product, nextQty: number) => {
    if (!supabase) return;
    if (!Number.isFinite(nextQty) || nextQty < 0) {
      setNotice({ type: 'error', text: 'Stock quantity cannot be negative.' });
      return;
    }

    setSavingId(product.id);
    const { error } = await supabase
      .from('products')
      .update({ stock: nextQty })
      .eq('id', product.id);

    setSavingId(null);

    if (error) {
      setNotice({ type: 'error', text: error.message });
      return;
    }

    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, stock: nextQty } : p))
    );
    setDraftStock((prev) => ({ ...prev, [product.id]: String(nextQty) }));
    setNotice({
      type: 'success',
      text: `Updated stock for ${product.name} to ${nextQty} unit(s).`,
    });
    await refreshStoreCatalog();
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (stockFilter === 'out' && p.stock !== 0) return false;
      if (stockFilter === 'low' && (p.stock <= 0 || p.stock > 5)) return false;
      if (stockFilter === 'healthy' && p.stock <= 5) return false;
      if (q && !`${p.name} ${p.category} ${p.bottle_size}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, categoryFilter, stockFilter, searchQuery]);

  const outCount = products.filter((p) => p.stock === 0).length;
  const lowCount = products.filter((p) => p.stock > 0 && p.stock <= 5).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#1C1614]/10">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#4A101D] mb-1.5">
            Atelier Reserve Control
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#1C1614]">
            Inventory Management
          </h1>
        </div>
        <div className="flex items-center gap-6 text-xs tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-[#A88751]">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{lowCount} Low Stock</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#4A101D] font-medium">
            <PackageX className="w-3.5 h-3.5" />
            <span>{outCount} Out of Stock</span>
          </span>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className={`px-4 py-3 text-xs border flex items-center justify-between gap-4 ${
            notice.type === 'success'
              ? 'border-[#C5A46D] bg-[#E8DCCB]/45 text-[#1C1614]'
              : 'border-[#4A101D]/40 bg-[#4A101D]/5 text-[#4A101D]'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#4A101D] shrink-0" />
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#1C1614]/15 bg-[#E8DCCB]/30 p-0.5">
            {(
              [
                { id: 'all', label: 'All Stock' },
                { id: 'out', label: 'Out of Stock' },
                { id: 'low', label: 'Low (1–5)' },
                { id: 'healthy', label: 'Healthy' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStockFilter(tab.id)}
                className={`px-3 py-2 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                  stockFilter === tab.id
                    ? 'bg-[#4A101D] text-[#F8F4EC]'
                    : 'text-[#1C1614]/70 hover:text-[#1C1614]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-white/75 border border-[#1C1614]/15 px-3 py-2 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Categories' : c}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#1C1614]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search fragrance inventory..."
            className="w-full pl-10 pr-4 py-2.5 bg-white/75 border border-[#1C1614]/15 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
          />
        </div>
      </div>

      {/* Inventory Table */}
      <div className="border border-[#1C1614]/12 bg-white/75 overflow-x-auto">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 bg-[#E8DCCB]/40 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-[#1C1614]/65">
            No fragrances match the selected inventory filter.
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1614]/15 text-[11px] tracking-[0.16em] uppercase text-[#1C1614]/60 bg-[#E8DCCB]/25">
                <th className="py-3.5 px-4 font-medium">Product</th>
                <th className="py-3.5 px-4 font-medium">Category</th>
                <th className="py-3.5 px-4 font-medium">Availability</th>
                <th className="py-3.5 px-4 font-medium text-right">Current Stock</th>
                <th className="py-3.5 px-4 font-medium text-right">Quick Stock Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1614]/10 text-sm">
              {filtered.map((product) => {
                const draftVal = Number.parseInt(draftStock[product.id] ?? String(product.stock), 10);
                const dirty = Number.isFinite(draftVal) && draftVal !== product.stock;
                const busy = savingId === product.id;

                return (
                  <tr key={product.id} className="hover:bg-[#E8DCCB]/20 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3 min-w-[210px]">
                        <div className="w-12 h-10 bg-[#E8DCCB]/40 overflow-hidden shrink-0">
                          <LuxuryImage
                            src={sanitizeImageUrl(product.image_url)}
                            alt={product.name}
                            fallbackLabel={product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#1C1614] truncate">{product.name}</p>
                          <p className="text-[11px] text-[#1C1614]/55 truncate">
                            {product.bottle_size}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#1C1614]/75 whitespace-nowrap">
                      {product.category}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {product.stock === 0 ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[#4A101D]">
                          <PackageX className="w-3.5 h-3.5" />
                          <span>Out of Stock</span>
                        </span>
                      ) : product.stock <= 5 ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[#A88751]">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Low Stock</span>
                        </span>
                      ) : (
                        <span className="text-xs uppercase tracking-[0.12em] text-[#1C1614]/70">
                          In Stock
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium tabular-nums">
                      {product.stock}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <button
                          type="button"
                          disabled={busy || product.stock <= 0}
                          onClick={() => persistStock(product, Math.max(0, product.stock - 1))}
                          aria-label={`Decrease stock for ${product.name}`}
                          className="w-8 h-8 flex items-center justify-center border border-[#1C1614]/20 hover:border-[#4A101D] disabled:opacity-40 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>

                        <input
                          type="number"
                          min={0}
                          aria-label={`Stock quantity for ${product.name}`}
                          value={draftStock[product.id] ?? String(product.stock)}
                          onChange={(e) =>
                            setDraftStock((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          className="w-16 h-8 px-2 text-center border border-[#1C1614]/20 bg-white text-xs tabular-nums focus:outline-none focus:border-[#4A101D]"
                        />

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => persistStock(product, product.stock + 1)}
                          aria-label={`Increase stock for ${product.name}`}
                          className="w-8 h-8 flex items-center justify-center border border-[#1C1614]/20 hover:border-[#4A101D] disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>

                        <button
                          type="button"
                          disabled={busy || !dirty}
                          onClick={() => persistStock(product, draftVal)}
                          className="h-8 px-3 bg-[#4A101D] text-[#F8F4EC] text-[11px] font-medium tracking-[0.14em] uppercase inline-flex items-center gap-1 hover:bg-[#1C1614] transition-colors disabled:opacity-35 cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          <span>Save</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
