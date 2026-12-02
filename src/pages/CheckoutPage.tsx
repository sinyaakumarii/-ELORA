import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Lock, Truck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCatalog } from '../context/CatalogContext';
import type { CheckoutResult } from '../types/database';
import { formatPKR, sanitizeImageUrl } from '../lib/format';
import { LuxuryImage } from '../components/LuxuryImage';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { items, subtotal, loading: cartLoading, refreshCart } = useCart();
  const { refreshProducts } = useCatalog();

  const [customerName, setCustomerName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile?.full_name && !customerName) {
      setCustomerName(profile.full_name);
    }
  }, [profile?.full_name, customerName]);

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);

    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter the recipient full name.');
      return;
    }
    if (address.trim().length < 5) {
      setErrorMsg('Please enter a complete delivery street address.');
      return;
    }
    if (city.trim().length < 2) {
      setErrorMsg('Please enter your delivery city.');
      return;
    }
    if (items.length === 0) {
      setErrorMsg('Your shopping bag is currently empty.');
      return;
    }

    setSubmitting(true);

    const { data, error } = await supabase.rpc('process_checkout', {
      p_customer_name: customerName.trim(),
      p_address: address.trim(),
      p_city: city.trim(),
      p_payment_method: 'Cash on Delivery',
    });

    if (error) {
      setSubmitting(false);
      setErrorMsg(error.message);
      return;
    }

    const result = data as CheckoutResult;

    await Promise.all([refreshCart(), refreshProducts()]);
    setSubmitting(false);

    navigate(`/order-confirmation/${result.order_id}`, {
      replace: true,
      state: { summary: result },
    });
  };

  if (cartLoading) {
    return (
      <div className="bg-[#F8F4EC] min-h-[75vh] py-16 flex items-center justify-center">
        <p className="text-xs tracking-[0.2em] uppercase text-[#1C1614]/60">
          Preparing Checkout...
        </p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="bg-[#F8F4EC] min-h-[75vh] py-24 px-4 text-center">
        <h1 className="font-serif text-4xl text-[#1C1614] mb-3">
          Your Bag is Empty
        </h1>
        <p className="text-sm text-[#1C1614]/70 mb-8">
          Select a fragrance from our collection before proceeding to checkout.
        </p>
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase"
        >
          Discover Fragrances
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#F8F4EC] min-h-screen py-12 md:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase text-[#1C1614]/65 hover:text-[#4A101D] mb-8"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Continue Shopping</span>
        </Link>

        <div className="pb-8 border-b border-[#1C1614]/10 mb-10">
          <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
            Maison ÉLORA
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#1C1614]">
            Checkout
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          {/* Delivery Details Form */}
          <form
            onSubmit={handleCheckout}
            className="lg:col-span-7 border border-[#1C1614]/10 bg-white/55 p-6 sm:p-8 space-y-6"
            noValidate
          >
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#1C1614] mb-1">
                Delivery Details
              </h2>
              <p className="text-xs text-[#1C1614]/65">
                Educational storefront demonstration — please enter sample delivery details only.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="border border-[#4A101D]/40 bg-[#4A101D]/5 px-4 py-3 text-xs text-[#4A101D]"
              >
                {errorMsg}
              </div>
            )}

            <div>
              <label
                htmlFor="checkout-name"
                className="block text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-2"
              >
                Recipient Full Name
              </label>
              <input
                id="checkout-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Zainab Raza"
                className="w-full px-4 py-3 bg-[#F8F4EC] border border-[#1C1614]/20 text-sm text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-address"
                className="block text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-2"
              >
                Delivery Address (Demo)
              </label>
              <input
                id="checkout-address"
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House 14, Street 7, Gulberg III"
                className="w-full px-4 py-3 bg-[#F8F4EC] border border-[#1C1614]/20 text-sm text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
              />
            </div>

            <div>
              <label
                htmlFor="checkout-city"
                className="block text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-2"
              >
                City
              </label>
              <input
                id="checkout-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Lahore"
                className="w-full px-4 py-3 bg-[#F8F4EC] border border-[#1C1614]/20 text-sm text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
              />
            </div>

            <div className="pt-4 border-t border-[#1C1614]/10">
              <h3 className="text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614]/75 mb-3">
                Payment Method
              </h3>
              <div className="border border-[#4A101D] bg-[#F8F4EC] p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Truck className="w-5 h-5 text-[#4A101D]" strokeWidth={1.5} />
                  <div>
                    <p className="text-sm font-medium text-[#1C1614]">
                      Cash on Delivery (COD)
                    </p>
                    <p className="text-xs text-[#1C1614]/65">
                      Settle in Pakistani Rupees upon courier arrival. No card details required.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-medium tracking-[0.14em] uppercase text-[#4A101D] shrink-0">
                  Selected
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.2em] uppercase inline-flex items-center justify-center gap-2 hover:bg-[#1C1614] transition-colors disabled:opacity-60 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{submitting ? 'Confirming Order...' : 'Place Order'}</span>
            </button>
          </form>

          {/* Order Summary */}
          <aside className="lg:col-span-5 border border-[#1C1614]/10 bg-[#E8DCCB]/30 p-6 sm:p-8 space-y-6">
            <h2 className="font-serif text-2xl font-medium text-[#1C1614]">
              Order Summary
            </h2>

            <ul className="divide-y divide-[#1C1614]/10">
              {items.map((item) => (
                <li key={item.id} className="py-4 flex items-center gap-4">
                  <div className="w-16 h-14 bg-[#F8F4EC] overflow-hidden shrink-0">
                    <LuxuryImage
                      src={sanitizeImageUrl(item.product.image_url)}
                      alt={item.product.name}
                      fallbackLabel={item.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-lg text-[#1C1614] truncate">
                      {item.product.name}
                    </p>
                    <p className="text-xs text-[#1C1614]/60 tabular-nums">
                      Qty {item.quantity} · {formatPKR(item.product.price)} each
                    </p>
                  </div>
                  <span className="text-sm font-medium text-[#1C1614] tabular-nums shrink-0">
                    {formatPKR(item.product.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="space-y-3 pt-4 border-t border-[#1C1614]/15 text-sm">
              <div className="flex justify-between text-[#1C1614]/75">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPKR(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#1C1614]/75">
                <span>Delivery</span>
                <span>Complimentary</span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-[#1C1614]/15">
                <span className="text-xs tracking-[0.16em] uppercase font-medium">
                  Total Payable (COD)
                </span>
                <span className="font-serif text-3xl font-medium text-[#4A101D] tabular-nums">
                  {formatPKR(subtotal)}
                </span>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
