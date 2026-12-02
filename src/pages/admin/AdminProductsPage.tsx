import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Archive,
  CheckCircle2,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCatalog } from '../../context/CatalogContext';
import type {
  DeleteArchiveResult,
  FragranceFamily,
  Product,
  ProductCategory,
} from '../../types/database';
import { formatPKR, sanitizeImageUrl } from '../../lib/format';
import { LuxuryImage } from '../../components/LuxuryImage';

const CATEGORIES: ProductCategory[] = ['Men', 'Women', 'Unisex', 'Luxury & Gift'];
const FAMILIES: FragranceFamily[] = [
  'Oud & Woods',
  'Floral Bouquet',
  'Amber & Resin',
  'Fresh Citrus & Musk',
];

const STUDIO_PRESET_IMAGES = [
  { label: 'Obsidian Men Flacon', path: '/images/products/midnight-oud.jpg' },
  { label: 'Crimson Crystal Rose', path: '/images/products/velvet-rose.jpg' },
  { label: 'Minimalist Amber Atelier', path: '/images/products/amber-silk.jpg' },
  { label: 'Burgundy Velvet Coffret', path: '/images/products/elora-prestige-box.jpg' },
  { label: 'Reserve Apothecary', path: '/images/products/golden-reserve.jpg' },
  { label: 'Coastal Slate Flacon', path: '/images/products/ocean-mist.jpg' },
];

interface ProductFormState {
  name: string;
  slug: string;
  description: string;
  category: ProductCategory;
  fragrance_family: FragranceFamily;
  top_notes: string;
  middle_notes: string;
  base_notes: string;
  bottle_size: string;
  price: string;
  stock: string;
  image_url: string;
  featured: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  slug: '',
  description: '',
  category: 'Unisex',
  fragrance_family: 'Amber & Resin',
  top_notes: '',
  middle_notes: '',
  base_notes: '',
  bottle_size: '100 ml Eau de Parfum',
  price: '',
  stock: '10',
  image_url: '/images/products/elora-signature.jpg',
  featured: false,
};

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function isValidImageReference(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function AdminProductsPage() {
  const { refreshProducts: refreshStoreCatalog } = useCatalog();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [archiveFilter, setArchiveFilter] = useState<'active' | 'archived' | 'all'>('active');

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Confirm delete / archive dialog state
  const [confirmTarget, setConfirmTarget] = useState<Product | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const loadAdminProducts = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setNotice({ type: 'error', text: error.message });
    } else {
      setProducts((data ?? []) as Product[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAdminProducts();
  }, [loadAdminProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (archiveFilter === 'active' && p.archived) return false;
      if (archiveFilter === 'archived' && !p.archived) return false;
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.description} ${p.fragrance_family} ${p.top_notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, archiveFilter, categoryFilter, searchQuery]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setSlugTouched(false);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description,
      category: product.category,
      fragrance_family: product.fragrance_family,
      top_notes: product.top_notes,
      middle_notes: product.middle_notes,
      base_notes: product.base_notes,
      bottle_size: product.bottle_size,
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url,
      featured: product.featured,
    });
    setSlugTouched(true);
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !supabase) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setFormError('Please upload a JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image size must be 5 MB or smaller.');
      return;
    }

    setFormError(null);
    setUploadingImage(true);

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const filePath = `perfumes/${crypto.randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('product-images')
      .upload(filePath, file, { contentType: file.type, upsert: false });

    if (uploadError) {
      setUploadingImage(false);
      setFormError(`Upload failed: ${uploadError.message}`);
      return;
    }

    const { data: publicUrlData } = supabase.storage
      .from('product-images')
      .getPublicUrl(filePath);

    setForm((prev) => ({ ...prev, image_url: publicUrlData.publicUrl }));
    setUploadingImage(false);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setFormError(null);

    const name = form.name.trim();
    const slug = toSlug(form.slug.trim() || name);
    const description = form.description.trim();
    const topNotes = form.top_notes.trim();
    const middleNotes = form.middle_notes.trim();
    const baseNotes = form.base_notes.trim();
    const bottleSize = form.bottle_size.trim();
    const priceNum = Number.parseInt(form.price, 10);
    const stockNum = Number.parseInt(form.stock, 10);

    if (name.length < 2) {
      setFormError('Product name must be at least 2 characters.');
      return;
    }
    if (!slug) {
      setFormError('Please provide a valid URL slug.');
      return;
    }
    if (description.length < 15) {
      setFormError('Please provide a fragrance description (at least 15 characters).');
      return;
    }
    if (!topNotes || !middleNotes || !baseNotes) {
      setFormError('Top, middle, and base fragrance notes are all required.');
      return;
    }
    if (!bottleSize) {
      setFormError('Bottle size is required (e.g. 100 ml Eau de Parfum).');
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setFormError('Price must be a positive whole amount in PKR.');
      return;
    }
    if (!Number.isFinite(stockNum) || stockNum < 0) {
      setFormError('Stock quantity must be 0 or greater.');
      return;
    }
    if (!isValidImageReference(form.image_url)) {
      setFormError('Provide a valid uploaded image, /images/... path, or HTTPS image URL.');
      return;
    }

    setSaving(true);

    const payload = {
      name,
      slug,
      description,
      category: form.category,
      fragrance_family: form.fragrance_family,
      top_notes: topNotes,
      middle_notes: middleNotes,
      base_notes: baseNotes,
      bottle_size: bottleSize,
      price: priceNum,
      stock: stockNum,
      image_url: form.image_url.trim(),
      featured: form.featured,
    };

    const { error } = editingProduct
      ? await supabase.from('products').update(payload).eq('id', editingProduct.id)
      : await supabase.from('products').insert(payload);

    setSaving(false);

    if (error) {
      setFormError(error.message);
      return;
    }

    setModalOpen(false);
    setNotice({
      type: 'success',
      text: editingProduct
        ? `${name} has been updated in the catalog.`
        : `${name} has been added to Maison ÉLORA.`,
    });
    await Promise.all([loadAdminProducts(), refreshStoreCatalog()]);
  };

  const handleToggleFeatured = async (product: Product) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('products')
      .update({ featured: !product.featured })
      .eq('id', product.id);

    if (error) {
      setNotice({ type: 'error', text: error.message });
      return;
    }
    await Promise.all([loadAdminProducts(), refreshStoreCatalog()]);
  };

  const handleRestoreProduct = async (product: Product) => {
    if (!supabase) return;
    const { error } = await supabase
      .from('products')
      .update({ archived: false })
      .eq('id', product.id);

    if (error) {
      setNotice({ type: 'error', text: error.message });
      return;
    }
    setNotice({ type: 'success', text: `${product.name} has been restored to the storefront.` });
    await Promise.all([loadAdminProducts(), refreshStoreCatalog()]);
  };

  const handleConfirmDeleteOrArchive = async () => {
    if (!supabase || !confirmTarget) return;
    setConfirmBusy(true);

    const { data, error } = await supabase.rpc('admin_delete_or_archive_product', {
      p_product_id: confirmTarget.id,
    });

    setConfirmBusy(false);
    setConfirmTarget(null);

    if (error) {
      setNotice({ type: 'error', text: error.message });
      return;
    }

    const result = data as DeleteArchiveResult;
    setNotice({
      type: 'success',
      text:
        result.action === 'archived'
          ? `${confirmTarget.name} was archived because it appears in existing customer orders.`
          : `${confirmTarget.name} was permanently deleted from the catalog.`,
    });

    await Promise.all([loadAdminProducts(), refreshStoreCatalog()]);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#1C1614]/10">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#4A101D] mb-1.5">
            Catalog Management
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#1C1614]">
            Fragrances &amp; Coffrets
          </h1>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-3 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#1C1614] transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Fragrance</span>
        </button>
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
            aria-label="Dismiss message"
            className="p-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-[#1C1614]/15 bg-[#E8DCCB]/30 p-0.5">
            {(['active', 'archived', 'all'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setArchiveFilter(tab)}
                className={`px-3.5 py-2 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                  archiveFilter === tab
                    ? 'bg-[#4A101D] text-[#F8F4EC]'
                    : 'text-[#1C1614]/70 hover:text-[#1C1614]'
                }`}
              >
                {tab === 'active' ? 'Active' : tab === 'archived' ? 'Archived' : 'All'}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-white/75 border border-[#1C1614]/15 px-3 py-2 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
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
            placeholder="Search fragrance name, family, notes..."
            className="w-full pl-10 pr-4 py-2.5 bg-white/75 border border-[#1C1614]/15 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
          />
        </div>
      </div>

      {/* Product Table */}
      <div className="border border-[#1C1614]/12 bg-white/75 overflow-x-auto">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-14 bg-[#E8DCCB]/40 animate-pulse" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <p className="font-serif text-2xl text-[#1C1614]">
              No Fragrances Found
            </p>
            <p className="text-xs text-[#1C1614]/65">
              Adjust your active filters or add a new fragrance to the archive.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1614]/15 text-[11px] tracking-[0.16em] uppercase text-[#1C1614]/60 bg-[#E8DCCB]/25">
                <th className="py-3.5 px-4 font-medium">Fragrance</th>
                <th className="py-3.5 px-4 font-medium">Category</th>
                <th className="py-3.5 px-4 font-medium">Family</th>
                <th className="py-3.5 px-4 font-medium text-right">Price</th>
                <th className="py-3.5 px-4 font-medium text-right">Stock</th>
                <th className="py-3.5 px-4 font-medium text-center">Featured</th>
                <th className="py-3.5 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1614]/10 text-sm">
              {filteredProducts.map((product) => (
                <tr
                  key={product.id}
                  className={`hover:bg-[#E8DCCB]/20 transition-colors ${
                    product.archived ? 'opacity-70 bg-[#E8DCCB]/15' : ''
                  }`}
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3 min-w-[220px]">
                      <div className="w-12 h-10 bg-[#E8DCCB]/40 overflow-hidden shrink-0">
                        <LuxuryImage
                          src={sanitizeImageUrl(product.image_url)}
                          alt={product.name}
                          fallbackLabel={product.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-[#1C1614] truncate">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-[#1C1614]/55 truncate">
                          {product.bottle_size}
                          {product.archived ? ' · Archived' : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#1C1614]/80 whitespace-nowrap">
                    {product.category}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#1C1614]/70 whitespace-nowrap">
                    {product.fragrance_family}
                  </td>
                  <td className="py-3.5 px-4 text-right font-medium tabular-nums whitespace-nowrap">
                    {formatPKR(product.price)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums whitespace-nowrap">
                    <span
                      className={
                        product.stock === 0
                          ? 'text-[#4A101D] font-semibold'
                          : product.stock <= 5
                          ? 'text-[#A88751] font-medium'
                          : 'text-[#1C1614]'
                      }
                    >
                      {product.stock}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center">
                    <button
                      type="button"
                      disabled={product.archived}
                      onClick={() => handleToggleFeatured(product)}
                      aria-label={
                        product.featured ? 'Remove from featured' : 'Mark as featured'
                      }
                      className={`p-1.5 transition-colors cursor-pointer disabled:opacity-35 ${
                        product.featured
                          ? 'text-[#C5A46D]'
                          : 'text-[#1C1614]/30 hover:text-[#1C1614]'
                      }`}
                    >
                      <Star
                        className="w-4 h-4"
                        fill={product.featured ? '#C5A46D' : 'none'}
                      />
                    </button>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(product)}
                        aria-label={`Edit ${product.name}`}
                        className="p-2 border border-[#1C1614]/15 text-[#1C1614] hover:border-[#4A101D] hover:text-[#4A101D] transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      {product.archived ? (
                        <button
                          type="button"
                          onClick={() => handleRestoreProduct(product)}
                          aria-label={`Restore ${product.name}`}
                          title="Restore to storefront"
                          className="p-2 border border-[#1C1614]/15 text-[#1C1614] hover:border-[#4A101D] hover:text-[#4A101D] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(product)}
                          aria-label={`Delete or archive ${product.name}`}
                          className="p-2 border border-[#1C1614]/15 text-[#4A101D] hover:bg-[#4A101D] hover:text-[#F8F4EC] hover:border-[#4A101D] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create / Edit Fragrance Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1614]/65 backdrop-blur-xs"
          onClick={() => setModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-[#F8F4EC] text-[#1C1614] border border-[#C5A46D]/50 max-h-[90vh] overflow-y-auto p-6 sm:p-8"
          >
            <div className="flex items-center justify-between pb-5 border-b border-[#1C1614]/10 mb-6">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#4A101D]">
                  {editingProduct ? 'Edit Creation' : 'New Creation'}
                </p>
                <h2 id="product-modal-title" className="font-serif text-3xl text-[#1C1614]">
                  {editingProduct ? editingProduct.name : 'Add Fragrance'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="w-9 h-9 flex items-center justify-center border border-[#1C1614]/15 hover:bg-[#4A101D] hover:text-[#F8F4EC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-6 border border-[#4A101D]/40 bg-[#4A101D]/5 px-4 py-3 text-xs text-[#4A101D]"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProduct} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    Perfume Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      setForm((prev) => ({
                        ...prev,
                        name: nextName,
                        slug: slugTouched ? prev.slug : toSlug(nextName),
                      }));
                    }}
                    placeholder="Saffron Nocturne"
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm focus:outline-none focus:border-[#4A101D]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    URL Slug *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setForm((prev) => ({ ...prev, slug: e.target.value }));
                    }}
                    placeholder="saffron-nocturne"
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm focus:outline-none focus:border-[#4A101D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        category: e.target.value as ProductCategory,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm focus:outline-none focus:border-[#4A101D]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    Fragrance Family *
                  </label>
                  <select
                    value={form.fragrance_family}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        fragrance_family: e.target.value as FragranceFamily,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm focus:outline-none focus:border-[#4A101D]"
                  >
                    {FAMILIES.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Describe the olfactory character, mood, and craftsmanship..."
                  className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm focus:outline-none focus:border-[#4A101D]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    Top Notes *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.top_notes}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, top_notes: e.target.value }))
                    }
                    placeholder="Bergamot, Saffron"
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm focus:outline-none focus:border-[#4A101D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    Heart Notes *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.middle_notes}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, middle_notes: e.target.value }))
                    }
                    placeholder="Turkish Rose, Oud"
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm focus:outline-none focus:border-[#4A101D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    Base Notes *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.base_notes}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, base_notes: e.target.value }))
                    }
                    placeholder="Ambergris, Sandalwood"
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm focus:outline-none focus:border-[#4A101D]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    Bottle Size *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.bottle_size}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, bottle_size: e.target.value }))
                    }
                    placeholder="100 ml Eau de Parfum"
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm focus:outline-none focus:border-[#4A101D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    Price (PKR) *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, price: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm tabular-nums focus:outline-none focus:border-[#4A101D]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-1.5">
                    Initial Stock *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={form.stock}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, stock: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 bg-white/80 border border-[#1C1614]/20 text-sm tabular-nums focus:outline-none focus:border-[#4A101D]"
                  />
                </div>
              </div>

              {/* Secure Image Upload or Studio Selection */}
              <div className="border border-[#1C1614]/15 bg-[#E8DCCB]/25 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[11px] font-medium tracking-[0.16em] uppercase text-[#1C1614]/80">
                    Fragrance Photography
                  </span>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#1C1614] text-[#F8F4EC] text-[11px] tracking-[0.14em] uppercase hover:bg-[#4A101D] transition-colors cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingImage}
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-3 aspect-[4/3] bg-white/80 border border-[#1C1614]/10 overflow-hidden">
                    <LuxuryImage
                      src={sanitizeImageUrl(form.image_url)}
                      alt="Product preview"
                      fallbackLabel="Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-9 space-y-2.5">
                    <input
                      type="text"
                      value={form.image_url}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, image_url: e.target.value }))
                      }
                      placeholder="/images/products/elora-signature.jpg or https://..."
                      className="w-full px-3 py-2 bg-white/80 border border-[#1C1614]/20 text-xs focus:outline-none focus:border-[#4A101D]"
                    />
                    <select
                      aria-label="Choose studio photography preset"
                      value=""
                      onChange={(e) => {
                        if (e.target.value) {
                          setForm((prev) => ({ ...prev, image_url: e.target.value }));
                        }
                      }}
                      className="w-full px-3 py-2 bg-white/80 border border-[#1C1614]/15 text-xs text-[#1C1614]/80 focus:outline-none focus:border-[#4A101D]"
                    >
                      <option value="">Or select an ÉLORA studio flacon image...</option>
                      {STUDIO_PRESET_IMAGES.map((preset) => (
                        <option key={preset.path} value={preset.path}>
                          {preset.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <label className="flex items-center gap-3 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, featured: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#4A101D]"
                />
                <span className="text-xs tracking-[0.14em] uppercase text-[#1C1614]">
                  Feature on ÉLORA Homepage Showcase
                </span>
              </label>

              <div className="pt-4 border-t border-[#1C1614]/10 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-3 border border-[#1C1614]/20 text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#E8DCCB]/50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="px-7 py-3 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#1C1614] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {saving
                    ? 'Saving...'
                    : editingProduct
                    ? 'Update Fragrance'
                    : 'Create Fragrance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete / Archive Confirmation Dialog */}
      {confirmTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1614]/65 backdrop-blur-xs"
          onClick={() => !confirmBusy && setConfirmTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#F8F4EC] border border-[#C5A46D]/50 p-7 space-y-5"
          >
            <div className="flex items-start gap-3">
              <Archive className="w-5 h-5 text-[#4A101D] shrink-0 mt-0.5" />
              <div className="space-y-2">
                <h2 className="font-serif text-2xl text-[#1C1614]">
                  Remove {confirmTarget.name}?
                </h2>
                <p className="text-xs text-[#1C1614]/75 leading-relaxed">
                  If this fragrance appears in customer order history, it will be safely <strong>archived</strong> so historical order records remain intact. Otherwise, it will be permanently deleted from the catalog.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={() => setConfirmTarget(null)}
                className="px-5 py-2.5 border border-[#1C1614]/20 text-xs font-medium tracking-[0.14em] uppercase cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={handleConfirmDeleteOrArchive}
                className="px-5 py-2.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.14em] uppercase hover:bg-[#1C1614] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {confirmBusy ? 'Processing...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
