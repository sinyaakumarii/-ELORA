import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Eye, Search, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCatalog } from '../../context/CatalogContext';
import type { Order, OrderStatus } from '../../types/database';
import { formatOrderDate, formatPKR } from '../../lib/format';

const ORDER_STATUSES: OrderStatus[] = [
  'Confirmed',
  'Preparing',
  'Dispatched',
  'Delivered',
  'Cancelled',
];

export function AdminOrdersPage() {
  const { refreshProducts } = useCatalog();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadOrders = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });

    if (error) {
      setNotice({ type: 'error', text: error.message });
    } else {
      setOrders((data ?? []) as Order[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (order: Order, nextStatus: OrderStatus) => {
    if (!supabase || order.status === nextStatus) return;
    setUpdatingId(order.id);

    const { error } = await supabase.rpc('admin_update_order_status', {
      p_order_id: order.id,
      p_status: nextStatus,
    });

    setUpdatingId(null);

    if (error) {
      setNotice({ type: 'error', text: error.message });
      return;
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
    );
    if (selectedOrder?.id === order.id) {
      setSelectedOrder((prev) => (prev ? { ...prev, status: nextStatus } : null));
    }

    setNotice({
      type: 'success',
      text: `Order ${order.order_number} updated to ${nextStatus}.`,
    });

    if (order.status === 'Cancelled' || nextStatus === 'Cancelled') {
      await refreshProducts();
    }
  };

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false;
      if (q) {
        const itemsText = (order.order_items ?? [])
          .map((i) => i.product_name)
          .join(' ');
        const hay = `${order.order_number} ${order.customer_name} ${order.city} ${order.address} ${itemsText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [orders, statusFilter, searchQuery]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#1C1614]/10">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#4A101D] mb-1.5">
            Order Fulfillment
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#1C1614]">
            Customer Orders
          </h1>
        </div>
        <p className="text-xs tracking-[0.14em] uppercase text-[#1C1614]/60 tabular-nums">
          {filteredOrders.length} of {orders.length} order(s)
        </p>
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

      {/* Search & Status Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 border border-[#1C1614]/15 bg-[#E8DCCB]/30 p-0.5">
          {(['All', ...ORDER_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-2 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === st
                  ? 'bg-[#4A101D] text-[#F8F4EC]'
                  : 'text-[#1C1614]/70 hover:text-[#1C1614]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-[#1C1614]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order #, customer, city, perfume..."
            className="w-full pl-10 pr-4 py-2.5 bg-white/75 border border-[#1C1614]/15 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D]"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="border border-[#1C1614]/12 bg-white/75 overflow-x-auto">
        {loading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 bg-[#E8DCCB]/40 animate-pulse" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-2">
            <p className="font-serif text-2xl text-[#1C1614]">No Matching Orders</p>
            <p className="text-xs text-[#1C1614]/65">
              Orders matching your filter criteria will appear here.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1C1614]/15 text-[11px] tracking-[0.16em] uppercase text-[#1C1614]/60 bg-[#E8DCCB]/25">
                <th className="py-3.5 px-4 font-medium">Order #</th>
                <th className="py-3.5 px-4 font-medium">Customer</th>
                <th className="py-3.5 px-4 font-medium">Destination</th>
                <th className="py-3.5 px-4 font-medium text-right">Items</th>
                <th className="py-3.5 px-4 font-medium text-right">Total</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 font-medium">Date</th>
                <th className="py-3.5 px-4 font-medium text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1C1614]/10 text-sm">
              {filteredOrders.map((order) => {
                const qtySum = (order.order_items ?? []).reduce(
                  (acc, i) => acc + i.quantity,
                  0
                );
                return (
                  <tr key={order.id} className="hover:bg-[#E8DCCB]/20 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-[#4A101D] tabular-nums whitespace-nowrap">
                      {order.order_number}
                    </td>
                    <td className="py-3.5 px-4 text-[#1C1614] whitespace-nowrap">
                      {order.customer_name}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#1C1614]/70 whitespace-nowrap">
                      {order.city}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">{qtySum}</td>
                    <td className="py-3.5 px-4 text-right font-medium tabular-nums whitespace-nowrap">
                      {formatPKR(order.total_amount)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <select
                        aria-label={`Update status for ${order.order_number}`}
                        disabled={updatingId === order.id}
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(order, e.target.value as OrderStatus)
                        }
                        className="bg-[#F8F4EC] border border-[#1C1614]/20 px-2.5 py-1.5 text-xs text-[#1C1614] focus:outline-none focus:border-[#4A101D] cursor-pointer disabled:opacity-50"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#1C1614]/65 whitespace-nowrap">
                      {formatOrderDate(order.created_at)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#1C1614]/20 text-[11px] font-medium tracking-[0.14em] uppercase hover:border-[#4A101D] hover:text-[#4A101D] transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Inspect</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Individual Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1614]/65 backdrop-blur-xs"
          onClick={() => setSelectedOrder(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#F8F4EC] border border-[#C5A46D]/50 max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-6"
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#1C1614]/10">
              <div>
                <p className="text-[11px] tracking-[0.2em] uppercase text-[#4A101D] tabular-nums">
                  {selectedOrder.order_number}
                </p>
                <h2 className="font-serif text-3xl text-[#1C1614]">
                  {selectedOrder.customer_name}
                </h2>
                <p className="text-xs text-[#1C1614]/60 mt-1">
                  Placed {formatOrderDate(selectedOrder.created_at)} ·{' '}
                  {selectedOrder.payment_method}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
                className="w-9 h-9 flex items-center justify-center border border-[#1C1614]/15 hover:bg-[#4A101D] hover:text-[#F8F4EC] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
              <div>
                <p className="text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/55 mb-1">
                  Demo Delivery Address
                </p>
                <p className="text-[#1C1614]">
                  {selectedOrder.address}, {selectedOrder.city}
                </p>
              </div>
              <div>
                <label
                  htmlFor="modal-order-status"
                  className="block text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/55 mb-1"
                >
                  Fulfillment Status
                </label>
                <select
                  id="modal-order-status"
                  disabled={updatingId === selectedOrder.id}
                  value={selectedOrder.status}
                  onChange={(e) =>
                    handleStatusChange(selectedOrder, e.target.value as OrderStatus)
                  }
                  className="w-full px-3 py-2 bg-white border border-[#1C1614]/20 text-xs focus:outline-none focus:border-[#4A101D]"
                >
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#1C1614]/55 mt-1.5">
                  Cancelling automatically restores purchased quantities back to product stock.
                </p>
              </div>
            </div>

            <div className="border-t border-[#1C1614]/10 pt-5 space-y-3">
              <h3 className="text-xs font-medium tracking-[0.18em] uppercase text-[#1C1614]/70">
                Purchased Fragrances
              </h3>
              <ul className="divide-y divide-[#1C1614]/10">
                {(selectedOrder.order_items ?? []).map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#1C1614]">{item.product_name}</p>
                      <p className="text-xs text-[#1C1614]/60 tabular-nums">
                        {item.quantity} &times; {formatPKR(item.unit_price)}
                      </p>
                    </div>
                    <span className="font-medium tabular-nums">
                      {formatPKR(item.unit_price * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="pt-4 border-t border-[#1C1614]/15 flex items-baseline justify-between">
                <span className="text-xs tracking-[0.18em] uppercase text-[#1C1614]/70">
                  Order Total
                </span>
                <span className="font-serif text-3xl font-medium text-[#4A101D] tabular-nums">
                  {formatPKR(selectedOrder.total_amount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
