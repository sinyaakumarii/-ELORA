import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import type { CartItemRow, Product } from '../types/database';
import { useAuth } from './AuthContext';

interface CartActionResult {
  ok: boolean;
  message?: string;
}

interface CartContextValue {
  items: CartItemRow[];
  loading: boolean;
  mutatingId: string | null;
  isDrawerOpen: boolean;
  totalItems: number;
  subtotal: number;
  toastMessage: string | null;
  clearToast: () => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  refreshCart: () => Promise<void>;
  addToCart: (product: Product, quantity?: number) => Promise<CartActionResult>;
  updateQuantity: (cartItemId: string, quantity: number) => Promise<CartActionResult>;
  removeItem: (cartItemId: string) => Promise<CartActionResult>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<CartItemRow[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [mutatingId, setMutatingId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  const clearToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const refreshCart = useCallback(async () => {
    if (!supabase || !user) {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const { data, error } = await supabase
      .from('cart_items')
      .select('id, user_id, product_id, quantity, created_at, product:products(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true });

    if (!error && data) {
      const normalized = (data as unknown as Array<{
        id: string;
        user_id: string;
        product_id: string;
        quantity: number;
        created_at: string;
        product: Product | Product[];
      }>)
        .map((row) => ({
          ...row,
          product: Array.isArray(row.product) ? row.product[0] : row.product,
        }))
        .filter((row): row is CartItemRow => Boolean(row.product));

      setItems(normalized);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const addToCart = useCallback(
    async (product: Product, quantity = 1): Promise<CartActionResult> => {
      if (!supabase) {
        showToast('Connect your Supabase project to enable the shopping bag.');
        return { ok: false, message: 'Supabase not configured.' };
      }

      if (!user) {
        showToast('Please sign in to save fragrances to your shopping bag.');
        navigate('/login', { state: { from: window.location.pathname } });
        return { ok: false, message: 'Authentication required.' };
      }

      if (product.stock <= 0) {
        showToast(`${product.name} is currently out of stock.`);
        return { ok: false, message: 'Out of stock.' };
      }

      setMutatingId(product.id);

      const existing = items.find((item) => item.product_id === product.id);
      const nextQuantity = Math.min(product.stock, (existing?.quantity ?? 0) + quantity);

      if (existing && existing.quantity >= product.stock) {
        setMutatingId(null);
        showToast(`Maximum available stock (${product.stock}) reached for ${product.name}.`);
        setIsDrawerOpen(true);
        return { ok: false, message: 'Maximum stock reached.' };
      }

      if (existing) {
        const { error } = await supabase
          .from('cart_items')
          .update({ quantity: nextQuantity })
          .eq('id', existing.id)
          .eq('user_id', user.id);

        if (error) {
          setMutatingId(null);
          showToast(error.message);
          return { ok: false, message: error.message };
        }
      } else {
        const { error } = await supabase.from('cart_items').insert({
          user_id: user.id,
          product_id: product.id,
          quantity: Math.min(quantity, product.stock),
        });

        if (error) {
          setMutatingId(null);
          showToast(error.message);
          return { ok: false, message: error.message };
        }
      }

      await refreshCart();
      setMutatingId(null);
      setIsDrawerOpen(true);
      showToast(`${product.name} added to your bag.`);
      return { ok: true };
    },
    [user, items, navigate, refreshCart, showToast]
  );

  const updateQuantity = useCallback(
    async (cartItemId: string, quantity: number): Promise<CartActionResult> => {
      if (!supabase || !user) return { ok: false };

      const target = items.find((i) => i.id === cartItemId);
      if (!target) return { ok: false };

      if (quantity <= 0) {
        setMutatingId(cartItemId);
        const { error } = await supabase
          .from('cart_items')
          .delete()
          .eq('id', cartItemId)
          .eq('user_id', user.id);
        await refreshCart();
        setMutatingId(null);
        return error ? { ok: false, message: error.message } : { ok: true };
      }

      if (quantity > target.product.stock) {
        showToast(`Only ${target.product.stock} bottle(s) of ${target.product.name} available.`);
        return { ok: false, message: 'Exceeds available stock.' };
      }

      setMutatingId(cartItemId);
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity })
        .eq('id', cartItemId)
        .eq('user_id', user.id);

      if (error) {
        setMutatingId(null);
        showToast(error.message);
        return { ok: false, message: error.message };
      }

      await refreshCart();
      setMutatingId(null);
      return { ok: true };
    },
    [user, items, refreshCart, showToast]
  );

  const removeItem = useCallback(
    async (cartItemId: string): Promise<CartActionResult> => {
      if (!supabase || !user) return { ok: false };
      setMutatingId(cartItemId);
      const { error } = await supabase
        .from('cart_items')
        .delete()
        .eq('id', cartItemId)
        .eq('user_id', user.id);

      await refreshCart();
      setMutatingId(null);
      if (error) {
        showToast(error.message);
        return { ok: false, message: error.message };
      }
      return { ok: true };
    },
    [user, refreshCart, showToast]
  );

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity * item.product.price, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        loading,
        mutatingId,
        isDrawerOpen,
        totalItems,
        subtotal,
        toastMessage,
        clearToast,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
