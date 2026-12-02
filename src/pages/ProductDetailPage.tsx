import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Minus, Plus, ShoppingBag } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useCatalog } from '../context/CatalogContext';
import { useCart } from '../context/CartContext';
import type { Product } from '../types/database';
import { formatPKR, sanitizeImageUrl } from '../lib/format';
import { LuxuryImage } from '../components/LuxuryImage';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { SupabaseSetupNotice } from '../components/SupabaseSetupNotice';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { products, isConfigured } = useCatalog();
  const { addToCart, mutatingId } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const [quantity, setQuantity] = useState<number>(1);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  useEffect(() => {
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  useEffect(() => {
    if (!slug) return;
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    supabase
      .from('products')
      .select('*')
      .eq('slug', slug)
      .eq('archived', false)
      .maybeSingle()
      .then(({ data }) => {
        if (!active) return;
        setProduct((data as Product | null) ?? null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.id !== product.id &&
          (p.category === product.category || p.fragrance_family === product.fragrance_family)
      )
      .slice(0, 3);
  }, [product, products]);

  if (!isConfigured) {
    return (
      <div className="bg-[#F8F4EC] min-h-screen py-20 px-4">
        <SupabaseSetupNotice />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="bg-[#F8F4EC] min-h-screen py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 animate-pulse">
          <div className="lg:col-span-6 aspect-[4/3] bg-[#E8DCCB]/50" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-4 w-32 bg-[#E8DCCB]" />
            <div className="h-10 w-2/3 bg-[#E8DCCB]" />
            <div className="h-24 w-full bg-[#E8DCCB]" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-[#F8F4EC] min-h-screen py-24 px-4 text-center">
        <h1 className="font-serif text-4xl text-[#1C1614] mb-4">
          Fragrance Not Found
        </h1>
        <p className="text-sm text-[#1C1614]/70 mb-8">
          The creation you are looking for may have moved or is no longer listed.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Collection</span>
        </Link>
      </div>
    );
  }

  const isOutOfStock = product.stock <= 0;
  const isAdding = mutatingId === product.id;

  return (
    <div className="bg-[#F8F4EC] min-h-screen py-10 md:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-8">
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#1C1614]/65 hover:text-[#4A101D] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Fragrance Collection</span>
          </Link>
        </nav>

        {/* Contiguous Purchase Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start pb-20 border-b border-[#1C1614]/10">
          {/* Left Sticky Image */}
          <div className="lg:col-span-6 lg:sticky lg:top-28">
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#E8DCCB]/40 border border-[#1C1614]/10 group">
              <LuxuryImage
                src={sanitizeImageUrl(product.image_url)}
                alt={`${product.name} luxury perfume flacon`}
                fallbackLabel={product.name}
                loading="eager"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
          </div>

          {/* Right Purchase Details */}
          <div className="lg:col-span-6 space-y-7">
            <div>
              <p className="text-xs tracking-[0.22em] uppercase text-[#4A101D] mb-2">
                {product.category}
                <span className="mx-2 text-[#C5A46D]">·</span>
                {product.fragrance_family}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#1C1614] mb-4">
                {product.name}
              </h1>

              <div className="flex flex-wrap items-baseline gap-5">
                <span className="text-2xl font-medium text-[#1C1614] tabular-nums">
                  {formatPKR(product.price)}
                </span>
                <span className="text-xs tracking-[0.14em] uppercase text-[#1C1614]/65">
                  {product.bottle_size}
                </span>
                <span
                  className={`text-xs tracking-[0.14em] uppercase font-medium tabular-nums ${
                    isOutOfStock
                      ? 'text-[#4A101D]'
                      : product.stock <= 5
                      ? 'text-[#A88751]'
                      : 'text-[#1C1614]/65'
                  }`}
                >
                  {isOutOfStock
                    ? 'Out of Stock'
                    : product.stock <= 5
                    ? `Limited Reserve · ${product.stock} left`
                    : `In Stock · ${product.stock} available`}
                </span>
              </div>
            </div>

            <p className="text-base text-[#1C1614]/80 leading-relaxed">
              {product.description}
            </p>

            {/* Olfactory Pyramid */}
            <div className="border-t border-b border-[#1C1614]/15 py-6 space-y-5">
              <h2 className="text-xs font-medium tracking-[0.22em] uppercase text-[#4A101D]">
                Olfactory Architecture
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="space-y-1.5">
                  <p className="text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/55">
                    Top Notes
                  </p>
                  <p className="text-sm text-[#1C1614] leading-relaxed">
                    {product.top_notes}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/55">
                    Heart Notes
                  </p>
                  <p className="text-sm text-[#1C1614] leading-relaxed">
                    {product.middle_notes}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/55">
                    Base Notes
                  </p>
                  <p className="text-sm text-[#1C1614] leading-relaxed">
                    {product.base_notes}
                  </p>
                </div>
              </div>
            </div>

            {/* Quantity & Add to Bag */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="inline-flex items-center border border-[#1C1614]/20 bg-white/60">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={quantity <= 1 || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-11 h-12 flex items-center justify-center text-[#1C1614] hover:bg-[#E8DCCB]/50 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-12 text-center text-sm font-medium tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={quantity >= product.stock || isOutOfStock}
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    className="w-11 h-12 flex items-center justify-center text-[#1C1614] hover:bg-[#E8DCCB]/50 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isOutOfStock || isAdding}
                  onClick={() => addToCart(product, quantity)}
                  className="flex-1 h-12 px-8 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.2em] uppercase inline-flex items-center justify-center gap-2.5 hover:bg-[#1C1614] transition-colors disabled:bg-[#E8DCCB] disabled:text-[#1C1614]/45 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>
                    {isOutOfStock
                      ? 'Currently Out of Stock'
                      : isAdding
                      ? 'Adding to Bag...'
                      : 'Add to Bag'}
                  </span>
                </button>
              </div>

              <p className="text-xs text-[#1C1614]/60">
                Complimentary ÉLORA presentation box included · Cash on Delivery available across Pakistan.
              </p>
            </div>
          </div>
        </div>

        {/* Related Fragrances */}
        {relatedProducts.length > 0 && (
          <section className="pt-16">
            <div className="flex items-end justify-between mb-10">
              <div>
                <p className="text-xs tracking-[0.22em] uppercase text-[#4A101D] mb-2">
                  Olfactory Pairings
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl font-normal text-[#1C1614]">
                  You May Also Appreciate
                </h2>
              </div>
              <Link
                to={`/shop?category=${encodeURIComponent(product.category)}`}
                className="text-xs tracking-[0.16em] uppercase text-[#4A101D] hover:text-[#1C1614]"
              >
                View {product.category}
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {relatedProducts.map((related) => (
                <ProductCard
                  key={related.id}
                  product={related}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
