import { useCallback, useEffect, useState } from "react";
import useAuth from "./useAuth";
import { getAllCategories } from "../services/categoryService";
import { getAllProducts } from "../services/productService";

// Items in stock come first. Each group keeps the newest listings first.
const inStockFirst = (products) => [...products].sort((a, b) => (a.quantity === 0) - (b.quantity === 0));

const useCatalog = () => {
  const { auth } = useAuth();
  const [state, setState] = useState({ status: "loading", products: [], categories: [] });

  const load = useCallback(async () => {
    setState((previous) => ({ ...previous, status: "loading" }));
    try {
      const [products, categories] = await Promise.all([getAllProducts(auth.token), getAllCategories()]);
      if (!products.success || !categories.success) throw new Error("Catalog request failed");
      setState({
        status: "ready",
        products: inStockFirst(products.products),
        categories: categories.categories,
      });
    } catch {
      setState((previous) => ({ ...previous, status: "error" }));
    }
  }, [auth.token]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
};

export default useCatalog;
