import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { Button, ButtonLink } from "../components/ui/Button";
import { inputStyles } from "../components/ui/buttonStyles";
import Pagination from "../components/ui/Pagination";
import { EmptyState, LoadError } from "../components/ui/States";
import useCategories from "../hooks/useCategories";
import usePageTitle from "../hooks/usePageTitle";
import useProducts from "../hooks/useProducts";

const SEARCH_DELAY_MS = 300;

const ProductPage = () => {
  usePageTitle("Browse items");
  // Filters live in the address, so results can be shared and the back button works.
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const categoryId = params.get("category") ?? "";
  const sort = params.get("sort") ?? "";
  const categories = useCategories();
  const { status, products, totalProducts, page, totalPages, refreshing, reload } = useProducts({
    q: query.trim(),
    category: categoryId,
    sort,
    page: params.get("page") ?? "",
  });

  const setFilter = (key, value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete("page");
        return next;
      },
      { replace: key === "q" },
    );

  // Typing updates the box at once, and searches after a short pause.
  const [text, setText] = useState(query);
  useEffect(() => setText(query), [query]);
  useEffect(() => {
    if (text === query) return undefined;
    const timer = setTimeout(() => setFilter("q", text), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const chip = (active) =>
    `min-h-10 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors ${
      active ? "border-accent bg-accent text-white" : "border-line bg-raised hover:border-accent"
    }`;

  return (
    <div className="page py-8 sm:py-10">
      <h1 className="text-3xl font-bold tracking-tight">Browse items</h1>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={20}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            aria-label="Search items"
            placeholder="Search books, gadgets, furniture"
            value={text}
            onChange={(event) => setText(event.target.value)}
            className={`${inputStyles} pl-10`}
          />
        </div>
        <select
          aria-label="Sort items"
          value={sort}
          onChange={(event) => setFilter("sort", event.target.value)}
          className={`${inputStyles} sm:w-52`}
        >
          <option value="">Newest first</option>
          <option value="low">Price: low to high</option>
          <option value="high">Price: high to low</option>
        </select>
      </div>

      <div
        role="group"
        aria-label="Filter by category"
        className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        <button
          type="button"
          aria-pressed={!categoryId}
          onClick={() => setFilter("category", "")}
          className={chip(!categoryId)}
        >
          All
        </button>
        {categories.map((category) => (
          <button
            key={category._id}
            type="button"
            aria-pressed={categoryId === category._id}
            onClick={() => setFilter("category", category._id)}
            className={chip(categoryId === category._id)}
          >
            {category.name}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {status === "loading" && <ProductGridSkeleton count={12} />}
        {status === "error" && (
          <LoadError onRetry={reload}>Items could not be loaded. Check your connection.</LoadError>
        )}
        {status === "ready" && (
          <>
            <p role="status" className="mb-5 text-sm text-muted">
              {totalProducts} {totalProducts === 1 ? "item" : "items"}
            </p>
            {products.length > 0 ? (
              <>
                <div aria-busy={refreshing} className={`transition-opacity ${refreshing ? "opacity-50" : ""}`}>
                  <ProductGrid products={products} />
                </div>
                <Pagination page={page} totalPages={totalPages} />
              </>
            ) : query || categoryId ? (
              <EmptyState
                title="No items match"
                action={
                  <Button variant="secondary" onClick={() => setParams({})}>
                    Clear filters
                  </Button>
                }
              >
                Try a shorter search or a different category.
              </EmptyState>
            ) : (
              <EmptyState
                title="Nothing to buy right now"
                action={<ButtonLink to="/user/dashboard/sell-product">Sell an item</ButtonLink>}
              >
                Your own listings are not shown here. Check back when other students list something.
              </EmptyState>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default ProductPage;
