import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { AdminCustomerSummary, Order } from '../../types/database';
import { formatOrderDate, formatPKR } from '../../lib/format';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerSummary | null>(
    null
  );
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const loadCustomers = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase.rpc('admin_get_customers');
    if (error) {
      setErrorMsg(error.message);
      setCustomers([]);
    } else {
      setCustomers((data ?? []) as AdminCustomerSummary[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openCustomerHistory = async (customer: AdminCustomerSummary) => {
    setSelectedCustomer(customer);
    if (!supabase) return;
    setOrdersLoading(true);

    const { data } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('user_id', customer.id)
      .order('created_at', { ascending: false });

    setCustomerOrders((data ?? []) as Order[]);
    setOrdersLoading(false);
  };

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => c.full_name.toLowerCase().includes(q));
  }, [customers, searchQuery]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#1C1614]/10">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#4A101D] mb-1.5">
            Client Registry
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#1C1614]">
            Registered Customers
          </h1>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#1C1614]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customer name..."
            className="w-full pl-10 pr-4 py-2.5 bg-white/75 border border-[#1C1614]/15 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="border border-[#4A101D]/40 bg-[#4A101D]/5 px-4 py-3 text-xs text-[#4A101D]">
          {errorMsg}
        </div>
      )}

      <div className="border border-[#1C1614]/12 bg-white/75 overflow-x-auto">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 bg-[#E8DCCB]/40 animate-pulse" />
            ))}
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <p className="font-serif text-2xl text-[#1C1614]">
              No Registered Clients Found
            </p>
            <p className="text-xs text-[#1C1614]/65">
              Client profiles appear here automatically when accounts are registered.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1614]/15 text-[11px] tracking-[0.16em] uppercase text-[#1C1614]/60 bg-[#E8DCCB]/25">
                <th className="py-3.5 px-4 font-medium">Customer Name</th>
                <th className="py-3.5 px-4 font-medium">Role</th>
                <th className="py-3.5 px-4 font-medium">Registered</th>
                <th className="py-3.5 px-4 font-medium text-right">Total Orders</th>
                <th className="py-3.5 px-4 font-medium text-right">Total Spending</th>
                <th className="py-3.5 px-4 font-medium text-right">Order History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1614]/10 text-sm">
              {filteredCustomers.map((customer) => (
                <tr key={customer.id} className="hover:bg-[#E8DCCB]/20 transition-colors">
                  <td className="py-3.5 px-4 font-medium text-[#1C1614] whitespace-nowrap">
                    {customer.full_name}
                  </td>
                  <td className="py-3.5 px-4 text-xs tracking-[0.14em] uppercase whitespace-nowrap">
                    <span
                      className={
                        customer.is_admin ? 'text-[#4A101D] font-medium' : 'text-[#1C1614]/60'
                      }
                    >
                      {customer.is_admin ? 'Administrator' : 'Client'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#1C1614]/70 whitespace-nowrap">
                    {formatOrderDate(customer.created_at)}
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums">
                    {customer.total_orders}
                  </td>
                  <td className="py-3.5 px-4 text-right font-medium tabular-nums whitespace-nowrap">
                    {formatPKR(Number(customer.total_spending))}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openCustomerHistory(customer)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1C1614]/20 text-[11px] font-medium tracking-[0.14em] uppercase hover:border-[#4A101D] hover:text-[#4A101D] transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>History</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Customer Order History Modal */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1614]/65 backdrop-blur-xs"
          onClick={() => setSelectedCustomer(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#F8F4EC] border border-[#C5A46D]/50 max-h-[88vh] overflow-y-auto p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#1C1614]/10">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#4A101D]">
                  Client Order History
                </p>
                <h2 className="font-serif text-3xl text-[#1C1614]">
                  {selectedCustomer.full_name}
                </h2>
                <p className="text-xs text-[#1C1614]/60 mt-1 tabular-nums">
                  Registered {formatOrderDate(selectedCustomer.created_at)} ·{' '}
                  {selectedCustomer.total_orders} order(s) ·{' '}
                  {formatPKR(Number(selectedCustomer.total_spending))} spent
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer order history"
                className="w-9 h-9 flex items-center justify-center border border-[#1C1614]/15 hover:bg-[#4A101D] hover:text-[#F8F4EC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {ordersLoading ? (
              <div className="py-10 text-center text-xs tracking-[0.16em] uppercase text-[#1C1614]/60">
                Loading Client Orders...
              </div>
            ) : customerOrders.length === 0 ? (
              <div className="py-12 text-center text-sm text-[#1C1614]/65">
                This client has not placed any orders yet.
              </div>
            ) : (
              <div className="space-y-4">
                {customerOrders.map((order) => (
                  <div
                    key={order.id}
                    className="border border-[#1C1614]/15 bg-white/70 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1C1614]/10">
                      <div>
                        <p className="text-xs font-medium text-[#4A101D] tabular-nums">
                          {order.order_number}
                        </p>
                        <p className="text-[11px] text-[#1C1614]/60">
                          {formatOrderDate(order.created_at)} · {order.city}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] uppercase tracking-[0.14em] text-[#4A101D] block">
                          {order.status}
                        </span>
                        <span className="text-sm font-medium tabular-nums">
                          {formatPKR(order.total_amount)}
                        </span>
                      </div>
                    </div>

                    <ul className="space-y-1 text-xs text-[#1C1614]/80">
                      {(order.order_items ?? []).map((item) => (
                        <li key={item.id} className="flex justify-between">
                          <span>
                            {item.product_name} &times; {item.quantity}
                          </span>
                          <span className="tabular-nums">
                            {formatPKR(item.unit_price * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
