import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { Product } from '../types/database';
import { formatPKR, sanitizeImageUrl } from '../lib/format';
import { useCart } from '../context/CartContext';
import { LuxuryImage } from './LuxuryImage';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { addToCart, mutatingId } = useCart();
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1C1614]/65 backdrop-blur-xs"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-view-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-4xl bg-[#F8F4EC] text-[#1C1614] border border-[#C5A46D]/40 overflow-hidden max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close quick preview"
              className="absolute top-4 right-4 z-10 w-10 h-10 flex items-center justify-center bg-[#F8F4EC]/90 border border-[#1C1614]/15 text-[#1C1614] hover:bg-[#4A101D] hover:text-[#F8F4EC] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 items-stretch">
              <div className="aspect-[4/3] md:aspect-auto md:min-h-[420px] bg-[#E8DCCB]/40 overflow-hidden">
                <LuxuryImage
                  src={sanitizeImageUrl(product.image_url)}
                  alt={product.name}
                  fallbackLabel={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] tracking-[0.2em] uppercase text-[#4A101D] mb-2">
                    {product.category}
                    <span className="mx-2 text-[#C5A46D]">·</span>
                    {product.fragrance_family}
                  </p>

                  <h2
                    id="quick-view-title"
                    className="font-serif text-3xl sm:text-4xl font-medium text-[#1C1614] mb-2"
                  >
                    {product.name}
                  </h2>

                  <div className="flex items-baseline gap-4 mb-5">
                    <span className="text-xl font-medium text-[#1C1614] tabular-nums">
                      {formatPKR(product.price)}
                    </span>
                    <span className="text-xs text-[#1C1614]/60">
                      {product.bottle_size}
                    </span>
                    <span className="text-xs text-[#1C1614]/60 tabular-nums">
                      {product.stock > 0 ? `${product.stock} in reserve` : 'Out of Stock'}
                    </span>
                  </div>

                  <p className="text-sm text-[#1C1614]/80 leading-relaxed mb-6">
                    {product.description}
                  </p>

                  <div className="space-y-2.5 border-t border-b border-[#1C1614]/10 py-4 mb-6 text-xs">
                    <div className="flex justify-between gap-4">
                      <span className="uppercase tracking-[0.14em] text-[#1C1614]/55 shrink-0">
                        Top Notes
                      </span>
                      <span className="text-right text-[#1C1614]/85">{product.top_notes}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="uppercase tracking-[0.14em] text-[#1C1614]/55 shrink-0">
                        Heart Notes
                      </span>
                      <span className="text-right text-[#1C1614]/85">{product.middle_notes}</span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="uppercase tracking-[0.14em] text-[#1C1614]/55 shrink-0">
                        Base Notes
                      </span>
                      <span className="text-right text-[#1C1614]/85">{product.base_notes}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="inline-flex items-center border border-[#1C1614]/20 bg-white/50">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        disabled={quantity <= 1 || product.stock <= 0}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-10 h-11 flex items-center justify-center text-[#1C1614] hover:bg-[#E8DCCB]/50 disabled:opacity-40 cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center text-sm font-medium tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        disabled={quantity >= product.stock || product.stock <= 0}
                        onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                        className="w-10 h-11 flex items-center justify-center text-[#1C1614] hover:bg-[#E8DCCB]/50 disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={product.stock <= 0 || mutatingId === product.id}
                      onClick={async () => {
                        const res = await addToCart(product, quantity);
                        if (res.ok) onClose();
                      }}
                      className="flex-1 h-11 inline-flex items-center justify-center gap-2 px-5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.16em] uppercase hover:bg-[#1C1614] transition-colors disabled:bg-[#E8DCCB] disabled:text-[#1C1614]/45 cursor-pointer"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>
                        {product.stock <= 0
                          ? 'Out of Stock'
                          : mutatingId === product.id
                          ? 'Adding...'
                          : 'Add to Bag'}
                      </span>
                    </button>
                  </div>

                  <Link
                    to={`/product/${product.slug}`}
                    onClick={onClose}
                    className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#4A101D] hover:text-[#1C1614] transition-colors pt-1"
                  >
                    <span>Explore Full Fragrance Profile</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
