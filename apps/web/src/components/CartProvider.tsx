"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
} from "react";

import type { Product } from "../data/products";

export type CartItem = {
  product: Product;
  quantity: number;
};

type CartContextType = {
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: number, quantity: number) => void;
  removeFromCart: (productId: number) => void;
  clearCart: () => void;
  cartCount: number;
  cartTotal: number;
};

const STORAGE_KEY = "ecommexe-cart";
const EMPTY_CART: CartItem[] = [];

const listeners = new Set<() => void>();

let cachedStorageValue: string | null | undefined;
let cachedCart: CartItem[] = EMPTY_CART;

function getCartSnapshot(): CartItem[] {
  const savedCart = localStorage.getItem(STORAGE_KEY);

  if (savedCart === cachedStorageValue) {
    return cachedCart;
  }

  cachedStorageValue = savedCart;

  if (!savedCart) {
    cachedCart = EMPTY_CART;
    return cachedCart;
  }

  try {
    const parsedCart: unknown = JSON.parse(savedCart);

    cachedCart = Array.isArray(parsedCart) ? parsedCart : EMPTY_CART;
  } catch {
    cachedCart = EMPTY_CART;
  }

  return cachedCart;
}

function getServerSnapshot(): CartItem[] {
  return EMPTY_CART;
}

function subscribe(callback: () => void) {
  listeners.add(callback);

  return () => {
    listeners.delete(callback);
  };
}

function saveCart(nextCart: CartItem[]) {
  const serializedCart = JSON.stringify(nextCart);

  localStorage.setItem(STORAGE_KEY, serializedCart);

  cachedStorageValue = serializedCart;
  cachedCart = nextCart;

  listeners.forEach((listener) => listener());
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const cart = useSyncExternalStore(
    subscribe,
    getCartSnapshot,
    getServerSnapshot
  );

  function addToCart(product: Product, quantity = 1) {
    const currentCart = getCartSnapshot();

    const existingItem = currentCart.find(
      (item) => item.product.id === product.id
    );

    const nextCart = existingItem
      ? currentCart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        )
      : [...currentCart, { product, quantity }];

    saveCart(nextCart);
  }

  function updateQuantity(productId: number, quantity: number) {
    if (quantity < 1) return;

    const nextCart = getCartSnapshot().map((item) =>
      item.product.id === productId
        ? { ...item, quantity }
        : item
    );

    saveCart(nextCart);
  }

  function removeFromCart(productId: number) {
    const nextCart = getCartSnapshot().filter(
      (item) => item.product.id !== productId
    );

    saveCart(nextCart);
  }

  function clearCart() {
    saveCart(EMPTY_CART);
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        cartCount,
        cartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
