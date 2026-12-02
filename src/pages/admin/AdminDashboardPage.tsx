import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  DollarSign,
  FlaskConical,
  PackageX,
  RefreshCw,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import type { AdminDashboardStats } from '../../types/database';
import { formatOrderDate, formatPKR, sanitizeImageUrl } from '../../lib/format';
import { LuxuryImage } from '../../components/LuxuryImage';

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [chartMetric, setChartMetric] = useState<'revenue' | 'orders'>('revenue');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setErrorMsg(null);

    const { data, error } = await supabase.rpc('admin_get_dashboard_stats');
    if (error) {
      setErrorMsg(error.message);
      setStats(null);
    } else {
      setStats(data as AdminDashboardStats);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="h-10 w-64 bg-[#E8DCCB]/60 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 bg-[#E8DCCB]/40 border border-[#1C1614]/10 animate-pulse"
            />
          ))}
        </div>
        <div className="h-72 bg-[#E8DCCB]/40 border border-[#1C1614]/10 animate-pulse" />
      </div>
    );
  }

  if (errorMsg || !stats) {
    return (
      <div className="border border-[#4A101D]/30 bg-[#4A101D]/5 p-8 text-center max-w-xl mx-auto my-12 space-y-4">
        <h2 className="font-serif text-3xl text-[#4A101D]">
          Unable to Load Dashboard Analytics
        </h2>
        <p className="text-sm text-[#1C1614]/75">
          {errorMsg || 'Please confirm admin_migration.sql has been executed.'}
        </p>
        <button
          type="button"
          onClick={loadStats}
          className="px-6 py-3 bg-[#4A101D] text-[#F8F4EC] text-xs font-medium tracking-[0.18em] uppercase cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const statCards = [
    {
      label: 'Total Products',
      value: String(stats.total_products),
      note:
        stats.archived_products > 0
          ? `${stats.archived_products} archived`
          : 'Active catalog',
      icon: FlaskConical,
      accent: 'text-[#4A101D]',
    },
    {
      label: 'Registered Customers',
      value: String(stats.total_customers),
      note: 'Client profiles',
      icon: Users,
      accent: 'text-[#4A101D]',
    },
    {
      label: 'Total Orders',
      value: String(stats.total_orders),
      note: 'All placed orders',
      icon: ShoppingBag,
      accent: 'text-[#4A101D]',
    },
    {
      label: 'Total Revenue',
      value: formatPKR(Number(stats.total_revenue)),
      note: 'Excludes cancelled',
      icon: DollarSign,
      accent: 'text-[#A88751]',
    },
    {
      label: 'Pending Orders',
      value: String(stats.pending_orders),
      note: 'Confirmed / Preparing / Dispatched',
      icon: Clock,
      accent: 'text-[#A88751]',
    },
    {
      label: 'Delivered Orders',
      value: String(stats.delivered_orders),
      note: 'Completed fulfillment',
      icon: CheckCircle2,
      accent: 'text-[#1C1614]',
    },
    {
      label: 'Low-Stock Perfumes',
      value: String(stats.low_stock_products),
      note: '1–5 units remaining',
      icon: AlertTriangle,
      accent: stats.low_stock_products > 0 ? 'text-[#A88751]' : 'text-[#1C1614]',
    },
    {
      label: 'Out-of-Stock Perfumes',
      value: String(stats.out_of_stock_products),
      note: 'Requires replenishment',
      icon: PackageX,
      accent: stats.out_of_stock_products > 0 ? 'text-[#4A101D]' : 'text-[#1C1614]',
    },
  ];

  const maxChartVal = Math.max(
    1,
    ...stats.sales_series.map((pt) =>
      chartMetric === 'revenue' ? Number(pt.revenue) : pt.orders_count
    )
  );

  const activePoint =
    stats.sales_series.find((p) => p.day === hoveredDay) ??
    stats.sales_series[stats.sales_series.length - 1] ??
    null;

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#1C1614]/10">
        <div>
          <p className="text-xs tracking-[0.22em] uppercase text-[#4A101D] mb-1.5">
            Live PostgreSQL Telemetry
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal text-[#1C1614]">
            Maison ÉLORA Overview
          </h1>
        </div>
        <button
          type="button"
          onClick={loadStats}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#1C1614]/20 bg-white/60 text-xs font-medium tracking-[0.16em] uppercase text-[#1C1614] hover:border-[#4A101D] hover:text-[#4A101D] transition-colors self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* 8 Animated KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {statCards.map((card, index) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={card.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: index * 0.03 }}
              className="border border-[#1C1614]/12 bg-white/75 p-5 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <span className="text-[11px] tracking-[0.18em] uppercase text-[#1C1614]/60">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${card.accent}`} strokeWidth={1.6} />
              </div>
              <div>
                <p className="font-serif text-3xl font-medium text-[#1C1614] tabular-nums">
                  {card.value}
                </p>
                <p className="text-[11px] text-[#1C1614]/55 mt-1">{card.note}</p>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Interactive Sales Chart + Best-Selling Perfumes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sales Overview Chart */}
        <section className="lg:col-span-7 border border-[#1C1614]/12 bg-white/75 p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1C1614]/10 mb-6">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#1C1614]">
                Sales Overview
              </h2>
              <p className="text-xs text-[#1C1614]/60 mt-0.5">
                {activePoint
                  ? `${activePoint.label}: ${formatPKR(Number(activePoint.revenue))} · ${activePoint.orders_count} order(s)`
                  : 'Derived directly from confirmed & active orders'}
              </p>
            </div>

            <div className="inline-flex border border-[#1C1614]/15 bg-[#F8F4EC] p-0.5 self-start">
              <button
                type="button"
                onClick={() => setChartMetric('revenue')}
                className={`px-3 py-1.5 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                  chartMetric === 'revenue'
                    ? 'bg-[#4A101D] text-[#F8F4EC]'
                    : 'text-[#1C1614]/70 hover:text-[#1C1614]'
                }`}
              >
                Revenue
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('orders')}
                className={`px-3 py-1.5 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors cursor-pointer ${
                  chartMetric === 'orders'
                    ? 'bg-[#4A101D] text-[#F8F4EC]'
                    : 'text-[#1C1614]/70 hover:text-[#1C1614]'
                }`}
              >
                Orders
              </button>
            </div>
          </div>

          {stats.sales_series.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-[#1C1614]/15 bg-[#F8F4EC]/50 p-6">
              <p className="font-serif text-xl text-[#1C1614] mb-1">
                No Order Activity Recorded Yet
              </p>
              <p className="text-xs text-[#1C1614]/60 max-w-sm">
                Once customers place orders through checkout, daily revenue and order volume trends will populate automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="h-56 flex items-end gap-2 sm:gap-3 pt-4 border-b border-[#1C1614]/15">
                {stats.sales_series.map((point) => {
                  const val =
                    chartMetric === 'revenue'
                      ? Number(point.revenue)
                      : point.orders_count;
                  const heightPct = Math.max(8, Math.round((val / maxChartVal) * 100));
                  const isHovered = hoveredDay === point.day;

                  return (
                    <div
                      key={point.day}
                      onMouseEnter={() => setHoveredDay(point.day)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className="flex-1 flex flex-col items-center justify-end h-full group cursor-pointer"
                    >
                      <span
                        className={`text-[10px] tabular-nums mb-1.5 transition-opacity ${
                          isHovered ? 'opacity-100 text-[#4A101D] font-medium' : 'opacity-0'
                        }`}
                      >
                        {chartMetric === 'revenue'
                          ? formatPKR(Number(point.revenue))
                          : point.orders_count}
                      </span>
                      <motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                        style={{ height: `${heightPct}%`, originY: 1 }}
                        className={`w-full max-w-[40px] transition-colors ${
                          isHovered
                            ? 'bg-[#4A101D]'
                            : 'bg-[#C5A46D] group-hover:bg-[#4A101D]'
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-[#1C1614]/60 tabular-nums overflow-x-auto">
                {stats.sales_series.map((point) => (
                  <span key={point.day} className="flex-1 text-center truncate">
                    {point.label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Best-Selling Perfumes */}
        <section className="lg:col-span-5 border border-[#1C1614]/12 bg-white/75 p-6">
          <div className="pb-5 border-b border-[#1C1614]/10 mb-5 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-2xl font-medium text-[#1C1614]">
                Best-Selling Fragrances
              </h2>
              <p className="text-xs text-[#1C1614]/60 mt-0.5">
                Ranked by actual units sold
              </p>
            </div>
            <Link
              to="/admin/products"
              className="text-[11px] tracking-[0.16em] uppercase text-[#4A101D] hover:text-[#1C1614]"
            >
              Catalog
            </Link>
          </div>

          {stats.best_selling_perfumes.length === 0 ? (
            <div className="h-56 flex flex-col items-center justify-center text-center border border-dashed border-[#1C1614]/15 bg-[#F8F4EC]/50 p-6">
              <p className="font-serif text-xl text-[#1C1614] mb-1">
                Awaiting First Sales
              </p>
              <p className="text-xs text-[#1C1614]/60">
                Top-performing perfumes will rank here automatically as orders are placed.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#1C1614]/10">
              {stats.best_selling_perfumes.map((item, idx) => (
                <li
                  key={item.product_id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-serif text-[#C5A46D] w-5 shrink-0 tabular-nums">
                      0{idx + 1}
                    </span>
                    <div className="w-11 h-10 bg-[#E8DCCB]/40 overflow-hidden shrink-0">
                      <LuxuryImage
                        src={sanitizeImageUrl(item.image_url)}
                        alt={item.product_name}
                        fallbackLabel={item.product_name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1C1614] truncate">
                        {item.product_name}
                      </p>
                      <p className="text-[11px] text-[#1C1614]/55">
                        {item.category || 'Collection'} ·{' '}
                        <span className="tabular-nums">{item.units_sold} sold</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[#4A101D] tabular-nums shrink-0">
                    {formatPKR(Number(item.revenue))}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Orders Table */}
      <section className="border border-[#1C1614]/12 bg-white/75 p-6">
        <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#1C1614]/10 mb-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-[#1C1614]">
              Recent Orders
            </h2>
            <p className="text-xs text-[#1C1614]/60 mt-0.5">
              Latest acquisitions across Maison ÉLORA
            </p>
          </div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-medium tracking-[0.16em] uppercase text-[#4A101D] hover:text-[#1C1614]"
          >
            <span>All Orders</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {stats.recent_orders.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#1C1614]/65">
            No customer orders have been placed yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1C1614]/15 text-[11px] tracking-[0.16em] uppercase text-[#1C1614]/60">
                  <th className="py-3 pr-4 font-medium">Order #</th>
                  <th className="py-3 px-4 font-medium">Customer</th>
                  <th className="py-3 px-4 font-medium">City</th>
                  <th className="py-3 px-4 font-medium text-right">Items</th>
                  <th className="py-3 px-4 font-medium text-right">Total</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 pl-4 font-medium text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C1614]/10 text-sm">
                {stats.recent_orders.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-[#E8DCCB]/25 transition-colors"
                  >
                    <td className="py-3.5 pr-4 font-medium text-[#4A101D] tabular-nums whitespace-nowrap">
                      {order.order_number}
                    </td>
                    <td className="py-3.5 px-4 text-[#1C1614] whitespace-nowrap">
                      {order.customer_name}
                    </td>
                    <td className="py-3.5 px-4 text-[#1C1614]/70 whitespace-nowrap">
                      {order.city}
                    </td>
                    <td className="py-3.5 px-4 text-right tabular-nums">
                      {order.item_count}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium tabular-nums whitespace-nowrap">
                      {formatPKR(order.total_amount)}
                    </td>
                    <td className="py-3.5 px-4 text-xs tracking-[0.12em] uppercase text-[#4A101D] whitespace-nowrap">
                      {order.status}
                    </td>
                    <td className="py-3.5 pl-4 text-right text-xs text-[#1C1614]/60 whitespace-nowrap">
                      {formatOrderDate(order.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
