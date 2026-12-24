import { useCallback, useEffect, useState } from "react";
import useAuth from "./useAuth";
import { getProducts } from "../services/productService";

// Recently viewed results, so going back shows them at once while they refresh.
const recent = new Map();
const MAX_RECENT = 20;

const remember = (key, data) => {
  recent.delete(key);
  recent.set(key, data);
  if (recent.size > MAX_RECENT) recent.delete(recent.keys().next().value);
};

const EMPTY = { products: [], totalProducts: 0, page: 1, totalPages: 1 };

// Loads one page of listings. While new results load, the previous ones stay on screen.
const useProducts = ({ q = "", category = "", sort = "", page = "", limit = 12 }) => {
  const { auth } = useAuth();
  const { token } = auth;
  const key = JSON.stringify([token, q, category, sort, page, limit]);
  const [state, setState] = useState(() => ({ key, data: recent.get(key), failed: false }));
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const request = new AbortController();
    if (recent.has(key)) setState({ key, data: recent.get(key), failed: false });

    getProducts({ q, category, sort, page, limit }, token, request.signal)
      .then((data) => {
        remember(key, data);
        setState({ key, data, failed: false });
      })
      .catch(() => {
        if (!request.signal.aborted) setState({ key, data: recent.get(key), failed: !recent.has(key) });
      });
    return () => request.abort();
  }, [key, q, category, sort, page, limit, token, attempt]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, failed: false }));
    setAttempt((count) => count + 1);
  }, []);

  let status = "ready";
  if (state.failed) status = "error";
  else if (!state.data) status = "loading";

  return { ...EMPTY, ...state.data, status, refreshing: status === "ready" && state.key !== key, reload };
};

export default useProducts;
