import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Order } from '../types/database';
import { formatOrderDate, formatPKR } from '../lib/format';

export function OrderConfirmationPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { user } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase || !user || !orderId) {
      setLoading(false);
      return;
    }

    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        setOrder((data as Order | null) ?? null);
        setLoading(false);
      });
  }, [orderId, user]);

  if (loading) {
    return (
      <div className="bg-[#F8F4EC] min-h-[75vh] flex items-center justify-center">
        <p className="text-xs tracking-[0.2em] uppercase text-[#1C1614]/60">
          Loading Order Confirmation...
        </p>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-[#F8F4EC] min-h-[75vh] py-24 px-4 text-center">
        <h1 className="font-serif text-4xl text-[#1C1614] mb-4">
          Order Record Unavailable
        </h1>
        <Link
          to="/orders"
          className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase"
        >
          View My Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-[#F8F4EC] min-h-[82vh] py-14 md:py-20 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto border border-[#C5A46D]/50 bg-white/60 p-8 sm:p-12">
        <div className="text-center pb-8 border-b border-[#1C1614]/10">
          <CheckCircle2
            className="w-11 h-11 text-[#4A101D] mx-auto mb-4"
            strokeWidth={1.3}
          />
          <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
            Order Confirmed
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#1C1614] mb-3">
            Thank You, {order.customer_name}
          </h1>
          <p className="text-sm text-[#1C1614]/70">
            Your ÉLORA selection is being prepared for Cash on Delivery dispatch.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-7 border-b border-[#1C1614]/10 text-sm">
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/55 mb-1">
              Order Number
            </p>
            <p className="font-medium text-[#1C1614] tabular-nums">
              {order.order_number}
            </p>
          </div>
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/55 mb-1">
              Date Placed
            </p>
            <p className="text-[#1C1614]">{formatOrderDate(order.created_at)}</p>
          </div>
          <div>
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/55 mb-1">
              Payment Method
            </p>
            <p className="text-[#1C1614]">{order.payment_method}</p>
          </div>
        </div>

        <div className="py-6 border-b border-[#1C1614]/10 text-sm">
          <p className="text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/55 mb-1">
            Delivery Destination
          </p>
          <p className="text-[#1C1614]">
            {order.address}, {order.city}
          </p>
        </div>

        <div className="py-6 space-y-4">
          <h2 className="text-xs font-medium tracking-[0.18em] uppercase text-[#1C1614]/65">
            Items Reserved
          </h2>
          <ul className="divide-y divide-[#1C1614]/10">
            {(order.order_items ?? []).map((item) => (
              <li key={item.id} className="py-3 flex justify-between text-sm">
                <span>
                  {item.product_name}{' '}
                  <span className="text-[#1C1614]/60 tabular-nums">
                    &times; {item.quantity}
                  </span>
                </span>
                <span className="font-medium tabular-nums">
                  {formatPKR(item.unit_price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-4 border-t border-[#1C1614]/15 flex items-baseline justify-between">
            <span className="text-xs tracking-[0.18em] uppercase text-[#1C1614]/70">
              Total Amount
            </span>
            <span className="font-serif text-3xl font-medium text-[#4A101D] tabular-nums">
              {formatPKR(order.total_amount)}
            </span>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row gap-3">
          <Link
            to="/orders"
            className="flex-1 py-3.5 px-6 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase text-center hover:bg-[#1C1614] transition-colors"
          >
            View Order History
          </Link>
          <Link
            to="/shop"
            className="flex-1 py-3.5 px-6 border border-[#1C1614]/25 text-[#1C1614] text-xs font-medium tracking-[0.18em] uppercase inline-flex items-center justify-center gap-2 hover:bg-[#E8DCCB]/40 transition-colors"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
