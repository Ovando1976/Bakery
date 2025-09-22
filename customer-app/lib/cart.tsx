import * as React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type CartItem = {
  itemId: string;
  name: string;
  qty: number;
  basePrice: number;
  options?: Record<string, any>;
  photoUrl?: string;
};
type CartState = { items: CartItem[]; pickupAt?: string };
type Ctx = CartState & {
  add: (it: CartItem) => void;
  remove: (itemId: string) => void;
  updateQty: (itemId: string, qty: number) => void;
  setPickupAt: (iso: string) => void;
  clear: () => void;
};
const STORAGE_KEY = "customer.cart.v1";
const CartContext = React.createContext<Ctx | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<CartState>({ items: [] });

  React.useEffect(() => {
    (async () => {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) setState(JSON.parse(raw));
    })();
  }, []);
  React.useEffect(() => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const add = (it: CartItem) =>
    setState((s) => ({ ...s, items: [...s.items, it] }));
  const remove = (itemId: string) =>
    setState((s) => ({
      ...s,
      items: s.items.filter((i) => i.itemId !== itemId),
    }));
  const updateQty = (itemId: string, qty: number) =>
    setState((s) => ({
      ...s,
      items: s.items.map((i) => (i.itemId === itemId ? { ...i, qty } : i)),
    }));
  const setPickupAt = (iso: string) =>
    setState((s) => ({ ...s, pickupAt: iso }));
  const clear = () => setState({ items: [] });

  return (
    <CartContext.Provider
      value={{ ...state, add, remove, updateQty, setPickupAt, clear }}
    >
      {children}
    </CartContext.Provider>
  );
}
export function useCart() {
  const ctx = React.useContext(CartContext);
  if (!ctx) throw new Error("CartProvider missing");
  return ctx;
}
