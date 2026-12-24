import { useState, createContext, useEffect, useCallback } from "react";

const CartContext = createContext();

const readCart = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("cart"));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(readCart);

  useEffect(() => {
    localStorage.setItem("cart", JSON.stringify(cart));
  }, [cart]);

  // Returns false when the cart already has every unit in stock. The API checks stock again at payment.
  const addToCart = ({ _id, name, price, image, quantity: stock }) => {
    const inCart = cart.find((item) => item._id === _id)?.quantity ?? 0;
    if (inCart >= stock) return false;

    setCart((items) =>
      inCart
        ? items.map((item) => (item._id === _id ? { ...item, price, stock, quantity: item.quantity + 1 } : item))
        : [...items, { _id, name, price, image, stock, quantity: 1 }],
    );
    return true;
  };

  const setQuantity = (id, quantity) =>
    setCart((items) => items.map((item) => (item._id === id ? { ...item, quantity } : item)));

  const removeFromCart = (id) => setCart((items) => items.filter((item) => item._id !== id));

  const clearCart = () => setCart([]);

  // A saved cart can be days old, so prices and stock are refreshed from the current listings.
  // Only the items that were looked up change, and any that are missing are no longer for sale.
  const syncCart = useCallback((products, ids) => {
    const current = new Map(products.map((product) => [product._id, product]));
    setCart((items) =>
      items.map((item) => {
        if (!ids.includes(item._id)) return item;
        const product = current.get(item._id);
        const stock = product?.quantity ?? 0;
        return {
          ...item,
          name: product?.name ?? item.name,
          price: product?.price ?? item.price,
          stock,
          quantity: Math.max(1, Math.min(item.quantity, stock)),
        };
      }),
    );
  }, []);

  return (
    <CartContext.Provider value={{ cart, addToCart, setQuantity, removeFromCart, clearCart, syncCart }}>
      {children}
    </CartContext.Provider>
  );
};

export { CartContext };
