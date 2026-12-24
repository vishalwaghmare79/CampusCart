import { useEffect, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const positions = new Map();

// New pages open at the top. Going back returns to where you were.
const useScrollMemory = () => {
  const { key, pathname, search } = useLocation();
  const navigationType = useNavigationType();
  const page = new URLSearchParams(search).get("page");

  useEffect(() => {
    window.history.scrollRestoration = "manual";
  }, []);

  // Stops listening before the next page moves the view, so the saved position is not overwritten.
  useLayoutEffect(() => {
    const save = () => positions.set(key, window.scrollY);
    window.addEventListener("scroll", save, { passive: true });
    return () => window.removeEventListener("scroll", save);
  }, [key]);

  useLayoutEffect(() => {
    if (navigationType === "POP") window.scrollTo(0, positions.get(key) ?? 0);
    // Only a new page or page number should move the view, not a filter or search.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useLayoutEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, page]);
};

export default useScrollMemory;
