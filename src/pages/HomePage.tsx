import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, Droplets, Gift, ShieldCheck, Truck } from 'lucide-react';
import { useCatalog } from '../context/CatalogContext';
import type { Product } from '../types/database';
import { ProductCard } from '../components/ProductCard';
import { QuickViewModal } from '../components/QuickViewModal';
import { LuxuryImage } from '../components/LuxuryImage';
import { SupabaseSetupNotice } from '../components/SupabaseSetupNotice';

const CATEGORY_CARDS = [
  {
    title: "Men's Collection",
    subtitle: 'Smoked agarwood, charred cedar & spice',
    category: 'Men',
    image: '/images/editorial/cat-men.jpg',
  },
  {
    title: "Women's Collection",
    subtitle: 'Centifolia rose, night jasmine & vanilla',
    category: 'Women',
    image: '/images/editorial/cat-women.jpg',
  },
  {
    title: 'Unisex Collection',
    subtitle: 'Warm sandalwood, white musk & bergamot',
    category: 'Unisex',
    image: '/images/editorial/cat-unisex.jpg',
  },
  {
    title: 'Luxury & Gift',
    subtitle: 'Velvet coffrets & pure reserve extraits',
    category: 'Luxury & Gift',
    image: '/images/editorial/cat-luxury.jpg',
  },
];

const SCENT_FAMILIES = [
  {
    index: '01',
    name: 'Oud & Woods',
    accords: 'Assam Agarwood · Atlas Cedar · Sandalwood · Vetiver',
    description:
      'Resinous timber and meditative dry woods aged for lingering warmth and commanding depth after dusk.',
  },
  {
    index: '02',
    name: 'Floral Bouquet',
    accords: 'Grasse Rose · Night Jasmine · Pink Peony · Neroli',
    description:
      'Hand-harvested petals distilled at first light to preserve delicate dew, velvety softness, and radiant lift.',
  },
  {
    index: '03',
    name: 'Amber & Resin',
    accords: 'Golden Labdanum · Siam Benzoin · Saffron · Vanilla Pod',
    description:
      'Molten balsamic resins folded with warm spice and toasted vanilla for an intimate, enveloping sillage.',
  },
  {
    index: '04',
    name: 'Fresh Citrus & Musk',
    accords: 'Calabrian Bergamot · Japanese Yuzu · Sea Salt · White Musk',
    description:
      'Sunlit citrus rinds suspended over crisp coastal minerals and skin-warmed linen musks.',
  },
];

const STORE_BENEFITS = [
  {
    icon: Droplets,
    title: 'Small-Batch Maceration',
    detail: 'Each blend rests in temperature-controlled vessels to achieve rounded harmony.',
  },
  {
    icon: Gift,
    title: 'Signature Presentation',
    detail: 'Every flacon arrives encased in ivory and deep burgundy protective packaging.',
  },
  {
    icon: Truck,
    title: 'Nationwide Cash on Delivery',
    detail: 'Reliable doorstep delivery across Lahore, Karachi, Islamabad, and beyond.',
  },
  {
    icon: ShieldCheck,
    title: 'Extrait Concentration',
    detail: 'High-oil formulations crafted for enduring longevity from morning until evening.',
  },
];

export function HomePage() {
  const { products, loading, isConfigured } = useCatalog();
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);

  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);

  const featuredProducts = products.filter((p) => p.featured).slice(0, 6);
  const newArrivals = products.slice(0, 3);
  const signatureProducts = products
    .filter((p) => p.category === 'Luxury & Gift' || p.slug === 'midnight-oud' || p.slug === 'velvet-rose')
    .slice(0, 3);

  const scrollToStory = () => {
    document.getElementById('our-story')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* 1. Full-Width Cinematic Hero Banner */}
      <section
        ref={heroRef}
        className="relative min-h-[78vh] md:min-h-[86vh] flex items-center overflow-hidden bg-[#1C1614]"
      >
        <motion.div
          style={{ y: heroImageY }}
          className="absolute inset-0 w-full h-[115%] -top-[5%]"
        >
          <LuxuryImage
            src="/images/editorial/hero-campaign.jpg"
            alt="ÉLORA luxury perfume bottles resting on draped burgundy silk velvet with dark crimson roses"
            loading="eager"
            className="w-full h-full object-cover object-center"
          />
        </motion.div>

        {/* Measured Contrast Scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#1C1614]/88 via-[#1C1614]/55 to-[#1C1614]/25"
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <p className="text-xs tracking-[0.28em] uppercase text-[#C5A46D] mb-5">
              ÉLORA · The Art of Fragrance
            </p>
            <h1 className="font-serif text-4xl sm:text-6xl lg:text-[68px] font-normal text-[#F8F4EC] leading-[1.06] tracking-tight mb-6">
              Leave an unforgettable impression.
            </h1>
            <p className="text-base sm:text-lg text-[#F8F4EC]/85 leading-relaxed max-w-xl mb-10 font-light">
              Discover fragrances crafted to capture moments, express individuality and turn the everyday into something extraordinary.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/shop"
                className="inline-flex items-center gap-3 px-8 py-4 bg-[#C5A46D] text-[#1C1614] text-xs font-semibold tracking-[0.2em] uppercase hover:bg-[#F8F4EC] transition-colors duration-200 whitespace-nowrap"
              >
                <span>Discover the Collection</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={scrollToStory}
                className="inline-flex items-center gap-3 px-8 py-4 border border-[#F8F4EC]/45 text-[#F8F4EC] text-xs font-medium tracking-[0.2em] uppercase hover:bg-[#F8F4EC]/10 hover:border-[#C5A46D] transition-colors duration-200 whitespace-nowrap cursor-pointer"
              >
                <span>Explore Our Story</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. Featured Fragrance Collection */}
      <section className="py-20 md:py-28 bg-[#F8F4EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 pb-6 border-b border-[#1C1614]/10">
            <div>
              <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
                Curated Selection
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#1C1614]">
                Featured Creations
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] uppercase text-[#4A101D] hover:text-[#1C1614] transition-colors whitespace-nowrap"
            >
              <span>View All 24 Fragrances</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {!isConfigured ? (
            <SupabaseSetupNotice />
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="bg-[#E8DCCB]/30 border border-[#1C1614]/10 h-[440px] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {featuredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 3. Shop by Fragrance Category */}
      <section className="py-20 md:py-24 bg-[#E8DCCB]/45 border-t border-b border-[#1C1614]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
              The House Archive
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#1C1614]">
              Shop by Category
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CATEGORY_CARDS.map((card) => (
              <Link
                key={card.category}
                to={`/shop?category=${encodeURIComponent(card.category)}`}
                className="group relative aspect-[3/4] overflow-hidden bg-[#1C1614] block"
              >
                <LuxuryImage
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#1C1614]/88 via-[#1C1614]/25 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 text-[#F8F4EC]">
                  <h3 className="font-serif text-2xl font-medium mb-1 group-hover:text-[#C5A46D] transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-xs text-[#F8F4EC]/75 leading-relaxed mb-3">
                    {card.subtitle}
                  </p>
                  <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] uppercase text-[#C5A46D]">
                    <span>Explore</span>
                    <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. New Arrivals */}
      {isConfigured && newArrivals.length > 0 && (
        <section className="py-20 md:py-24 bg-[#F8F4EC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 pb-6 border-b border-[#1C1614]/10">
              <div>
                <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
                  Latest Releases
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#1C1614]">
                  New Arrivals
                </h2>
              </div>
              <Link
                to="/shop?sort=newest"
                className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] uppercase text-[#4A101D] hover:text-[#1C1614] transition-colors whitespace-nowrap"
              >
                <span>Shop Newest Editions</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {newArrivals.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Signature Collection */}
      {isConfigured && signatureProducts.length > 0 && (
        <section className="py-20 md:py-28 bg-[#1C1614] text-[#F8F4EC]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 pb-6 border-b border-[#F8F4EC]/15">
              <div>
                <p className="text-xs tracking-[0.26em] uppercase text-[#C5A46D] mb-2">
                  Haute Parfumerie
                </p>
                <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#F8F4EC]">
                  The Signature Collection
                </h2>
              </div>
              <Link
                to="/shop?category=Luxury+%26+Gift"
                className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] uppercase text-[#C5A46D] hover:text-[#F8F4EC] transition-colors whitespace-nowrap"
              >
                <span>Explore Private Reserve</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {signatureProducts.map((product) => (
                <div
                  key={product.id}
                  className="group border border-[#F8F4EC]/15 bg-[#F8F4EC]/[0.03] flex flex-col"
                >
                  <Link
                    to={`/product/${product.slug}`}
                    className="block aspect-[4/3] overflow-hidden bg-[#1C1614]"
                  >
                    <LuxuryImage
                      src={product.image_url}
                      alt={product.name}
                      fallbackLabel={product.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </Link>
                  <div className="p-6 flex flex-col flex-1 justify-between">
                    <div>
                      <p className="text-[11px] tracking-[0.2em] uppercase text-[#C5A46D] mb-2">
                        {product.fragrance_family}
                      </p>
                      <Link
                        to={`/product/${product.slug}`}
                        className="font-serif text-2xl text-[#F8F4EC] hover:text-[#C5A46D] transition-colors block mb-2"
                      >
                        {product.name}
                      </Link>
                      <p className="text-sm text-[#F8F4EC]/70 leading-relaxed line-clamp-2 mb-5">
                        {product.description}
                      </p>
                    </div>
                    <div className="pt-4 border-t border-[#F8F4EC]/10 flex items-center justify-between">
                      <span className="text-sm font-medium text-[#F8F4EC] tabular-nums">
                        Rs. {product.price.toLocaleString('en-PK')}
                      </span>
                      <Link
                        to={`/product/${product.slug}`}
                        className="text-xs tracking-[0.18em] uppercase text-[#C5A46D] hover:text-[#F8F4EC] transition-colors"
                      >
                        Discover
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Editorial Story Section */}
      <section id="our-story" className="py-20 md:py-28 bg-[#F8F4EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-stretch">
            <div className="lg:col-span-6 overflow-hidden bg-[#E8DCCB]/40">
              <LuxuryImage
                src="/images/editorial/atelier-story.jpg"
                alt="ÉLORA perfumery bench with raw oud wood, golden amber resin, and crimson rose petals"
                className="w-full h-full min-h-[360px] object-cover"
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-center py-4">
              <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-4">
                Maison ÉLORA
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl font-normal text-[#1C1614] leading-[1.12] mb-6">
                Every fragrance tells a story.
              </h2>
              <div className="space-y-4 text-[#1C1614]/80 text-base leading-relaxed mb-8">
                <p>
                  Born from an obsession with memory and raw botanical craft, ÉLORA approaches perfumery as quiet architecture. Each composition begins with unhurried extraction—aged Assam agarwood, first-light Grasse roses, cold-pressed Calabrian bergamot, and molten golden labdanum.
                </p>
                <p>
                  Rather than fleeting seasonal trends, our small-batch blends macerate slowly in dark glass until every top, heart, and base note settles into seamless harmony on skin. One mist becomes an unspoken signature that lingers long after you leave the room.
                </p>
              </div>
              <div className="pt-4 border-t border-[#1C1614]/15 flex flex-wrap items-center gap-8">
                <div>
                  <p className="font-serif text-2xl text-[#4A101D]">24</p>
                  <p className="text-xs tracking-[0.14em] uppercase text-[#1C1614]/60">
                    Original Compositions
                  </p>
                </div>
                <div>
                  <p className="font-serif text-2xl text-[#4A101D]">Extrait &amp; EDP</p>
                  <p className="text-xs tracking-[0.14em] uppercase text-[#1C1614]/60">
                    High-Oil Concentration
                  </p>
                </div>
                <Link
                  to="/shop"
                  className="ml-auto inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] uppercase text-[#4A101D] hover:text-[#1C1614] transition-colors"
                >
                  <span>Browse the Archive</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Fragrance Discovery: Scent Families */}
      <section className="py-20 md:py-24 bg-[#E8DCCB]/40 border-t border-[#1C1614]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-14">
            <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
              Olfactory Discovery
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl font-normal text-[#1C1614] mb-4">
              Explore Our Four Scent Families
            </h2>
            <p className="text-sm sm:text-base text-[#1C1614]/75 leading-relaxed">
              Every ÉLORA creation belongs to a distinct olfactory temperament. Select a family to discover compositions attuned to your mood and season.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {SCENT_FAMILIES.map((family) => (
              <Link
                key={family.name}
                to={`/shop?family=${encodeURIComponent(family.name)}`}
                className="group bg-[#F8F4EC] border border-[#1C1614]/10 p-7 flex flex-col justify-between hover:border-[#4A101D] transition-colors duration-200"
              >
                <div>
                  <span className="font-serif text-sm tracking-[0.2em] text-[#C5A46D] block mb-4">
                    {family.index}
                  </span>
                  <h3 className="font-serif text-2xl font-medium text-[#1C1614] group-hover:text-[#4A101D] transition-colors mb-3">
                    {family.name}
                  </h3>
                  <p className="text-xs tracking-wide text-[#4A101D]/85 mb-4 leading-relaxed">
                    {family.accords}
                  </p>
                  <p className="text-sm text-[#1C1614]/70 leading-relaxed mb-6">
                    {family.description}
                  </p>
                </div>

                <span className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614] group-hover:text-[#4A101D] pt-4 border-t border-[#1C1614]/10">
                  <span>Filter by {family.name}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Gift Collection Promotional Banner */}
      <section className="bg-[#4A101D] text-[#F8F4EC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs tracking-[0.26em] uppercase text-[#C5A46D]">
                The Art of Gifting
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl font-normal leading-[1.1] text-[#F8F4EC]">
                Burgundy Velvet Coffrets &amp; Collector Editions
              </h2>
              <p className="text-sm sm:text-base text-[#F8F4EC]/80 leading-relaxed max-w-lg">
                From the five-piece Discovery Gift Set to the flagship ÉLORA Prestige Box, our presentation coffrets pair heirloom bottles with satin-lined keepsake cases.
              </p>
              <div className="pt-2">
                <Link
                  to="/shop?category=Luxury+%26+Gift"
                  className="inline-flex items-center gap-3 px-8 py-4 bg-[#C5A46D] text-[#1C1614] text-xs font-semibold tracking-[0.2em] uppercase hover:bg-[#F8F4EC] transition-colors"
                >
                  <span>Shop Gift Collection</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 overflow-hidden border border-[#C5A46D]/35">
              <LuxuryImage
                src="/images/editorial/cat-luxury.jpg"
                alt="ÉLORA burgundy velvet perfume coffret gift box with three gold-capped crystal flacons"
                className="w-full aspect-[4/3] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* 9. Store Benefits Section */}
      <section className="py-16 bg-[#F8F4EC] border-t border-[#1C1614]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STORE_BENEFITS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-3">
                  <Icon className="w-5 h-5 text-[#4A101D]" strokeWidth={1.5} />
                  <h3 className="font-serif text-xl font-medium text-[#1C1614]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#1C1614]/70 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
    </div>
  );
}
