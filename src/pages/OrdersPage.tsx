import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Package } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { Order } from '../types/database';
import { formatOrderDate, formatPKR } from '../lib/format';

export function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }

    supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          setErrorMsg(error.message);
        } else {
          setOrders((data ?? []) as Order[]);
        }
        setLoading(false);
      });
  }, [user]);

  return (
    <div className="bg-[#F8F4EC] min-h-[82vh] py-12 md:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-8 border-b border-[#1C1614]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs tracking-[0.24em] uppercase text-[#4A101D] mb-2">
              Order Archive
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-normal text-[#1C1614]">
              My Orders
            </h1>
          </div>
          <Link
            to="/account"
            className="text-xs tracking-[0.16em] uppercase text-[#4A101D] hover:text-[#1C1614]"
          >
            Back to Profile
          </Link>
        </div>

        {loading ? (
          <div className="space-y-6">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 bg-[#E8DCCB]/35 border border-[#1C1614]/10 animate-pulse"
              />
            ))}
          </div>
        ) : errorMsg ? (
          <div className="border border-[#4A101D]/30 bg-[#4A101D]/5 p-6 text-sm text-[#4A101D]">
            {errorMsg}
          </div>
        ) : orders.length === 0 ? (
          <div className="border border-[#1C1614]/10 bg-white/50 py-16 px-6 text-center">
            <Package className="w-10 h-10 text-[#C5A46D] mx-auto mb-4" strokeWidth={1.3} />
            <h2 className="font-serif text-3xl text-[#1C1614] mb-2">
              No Orders Yet
            </h2>
            <p className="text-sm text-[#1C1614]/70 mb-7 max-w-md mx-auto">
              Once you complete a fragrance order, your confirmation numbers, items, and delivery statuses will appear here.
            </p>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase hover:bg-[#1C1614] transition-colors"
            >
              <span>Discover the Collection</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {orders.map((order) => (
              <article
                key={order.id}
                className="border border-[#1C1614]/15 bg-white/55 p-6 sm:p-8"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#1C1614]/10">
                  <div className="space-y-1">
                    <p className="text-xs tracking-[0.18em] uppercase text-[#4A101D] tabular-nums">
                      Order {order.order_number}
                    </p>
                    <p className="text-xs text-[#1C1614]/60">
                      Placed on {formatOrderDate(order.created_at)} · {order.payment_method}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-xs tracking-[0.16em] uppercase font-medium text-[#4A101D] block mb-1">
                      {order.status}
                    </span>
                    <span className="font-serif text-2xl font-medium text-[#1C1614] tabular-nums">
                      {formatPKR(order.total_amount)}
                    </span>
                  </div>
                </div>

                <ul className="divide-y divide-[#1C1614]/10 my-4">
                  {(order.order_items ?? []).map((item) => (
                    <li
                      key={item.id}
                      className="py-3 flex items-center justify-between gap-4 text-sm"
                    >
                      <div>
                        <span className="font-medium text-[#1C1614]">
                          {item.product_name}
                        </span>
                        <span className="text-xs text-[#1C1614]/60 ml-3 tabular-nums">
                          Qty {item.quantity} &times; {formatPKR(item.unit_price)}
                        </span>
                      </div>
                      <span className="text-[#1C1614] tabular-nums">
                        {formatPKR(item.unit_price * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pt-4 border-t border-[#1C1614]/10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1C1614]/65">
                  <span>
                    Deliver to: {order.customer_name}, {order.address}, {order.city}
                  </span>
                  <Link
                    to={`/order-confirmation/${order.id}`}
                    className="text-[#4A101D] uppercase tracking-[0.14em] hover:text-[#1C1614]"
                  >
                    View Receipt
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
