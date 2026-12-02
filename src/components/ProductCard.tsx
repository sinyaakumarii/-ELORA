import { Link } from 'react-router-dom';
import { Eye, ShoppingBag } from 'lucide-react';
import type { Product } from '../types/database';
import { formatPKR, sanitizeImageUrl } from '../lib/format';
import { useCart } from '../context/CartContext';
import { LuxuryImage } from './LuxuryImage';

interface ProductCardProps {
  product: Product;
  onQuickView?: (product: Product) => void;
}

export function ProductCard({ product, onQuickView }: ProductCardProps) {
  const { addToCart, mutatingId } = useCart();
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;
  const isAdding = mutatingId === product.id;

  return (
    <article className="group flex flex-col bg-[#F8F4EC] border border-[#1C1614]/10 transition-all duration-300 hover:-translate-y-0.5 hover:border-[#C5A46D]/60">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8DCCB]/40">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <LuxuryImage
            src={sanitizeImageUrl(product.image_url)}
            alt={`${product.name} — ${product.bottle_size}`}
            fallbackLabel={product.name}
            className={`w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
              isOutOfStock ? 'opacity-70 grayscale-[35%]' : ''
            }`}
          />
        </Link>

        {onQuickView && (
          <button
            type="button"
            onClick={() => onQuickView(product)}
            aria-label={`Quick preview ${product.name}`}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-2 bg-[#F8F4EC]/95 text-[#1C1614] text-xs font-medium tracking-wider uppercase border border-[#1C1614]/15 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 focus:translate-y-0 transition-all duration-200 hover:bg-[#4A101D] hover:text-[#F8F4EC] hover:border-[#4A101D] cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Preview</span>
          </button>
        )}
      </div>

      <div className="flex flex-col flex-1 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 text-[11px] tracking-[0.16em] uppercase text-[#1C1614]/60 mb-2">
          <span className="truncate">
            {product.category}
            <span aria-hidden="true" className="mx-1.5 text-[#C5A46D]">
              ·
            </span>
            {product.fragrance_family}
          </span>
          {isOutOfStock ? (
            <span className="text-[#4A101D] font-semibold shrink-0">Sold Out</span>
          ) : isLowStock ? (
            <span className="text-[#A88751] font-medium shrink-0">
              {product.stock} left
            </span>
          ) : null}
        </div>

        <Link
          to={`/product/${product.slug}`}
          className="font-serif text-xl sm:text-2xl font-medium text-[#1C1614] group-hover:text-[#4A101D] transition-colors leading-snug mb-1.5"
        >
          {product.name}
        </Link>

        <p className="text-xs text-[#1C1614]/65 line-clamp-1 mb-4">
          {product.top_notes}
        </p>

        <div className="mt-auto pt-4 border-t border-[#1C1614]/10 flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-sm sm:text-base font-medium text-[#1C1614] tabular-nums">
              {formatPKR(product.price)}
            </span>
            <span className="text-[11px] text-[#1C1614]/55">{product.bottle_size}</span>
          </div>

          <button
            type="button"
            disabled={isOutOfStock || isAdding}
            onClick={() => addToCart(product, 1)}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium tracking-[0.14em] uppercase transition-colors duration-200 whitespace-nowrap shrink-0 min-h-[40px] ${
              isOutOfStock
                ? 'bg-[#E8DCCB] text-[#1C1614]/45 cursor-not-allowed'
                : 'bg-[#4A101D] text-[#F8F4EC] hover:bg-[#1C1614] cursor-pointer disabled:opacity-60'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {isOutOfStock ? 'Out of Stock' : isAdding ? 'Adding...' : 'Add to Bag'}
            </span>
          </button>
        </div>
      </div>
    </article>
  );
}
