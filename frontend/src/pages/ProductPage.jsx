import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { Button, ButtonLink } from "../components/ui/Button";
import { inputStyles } from "../components/ui/buttonStyles";
import { EmptyState, LoadError } from "../components/ui/States";
import useCatalog from "../hooks/useCatalog";
import usePageTitle from "../hooks/usePageTitle";

const SORTS = {
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
};

const ProductPage = () => {
  usePageTitle("Browse items");
  const { status, products, categories, reload } = useCatalog();
  // Filters live in the address, so results can be shared and the back button works.
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const categoryId = params.get("category") ?? "";
  const sort = params.get("sort") ?? "";

  const setFilter = (key, value) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: key === "q" },
    );

  const words = query.trim().toLowerCase();
  const results = products.filter(
    (product) =>
      (!categoryId || product.category?._id === categoryId) &&
      (!words || `${product.name} ${product.description}`.toLowerCase().includes(words)),
  );
  if (SORTS[sort]) results.sort((a, b) => (a.quantity === 0) - (b.quantity === 0) || SORTS[sort](a, b));

  const chip = (active) =>
    `min-h-10 whitespace-nowrap rounded-full border px-4 text-sm font-medium transition-colors ${
      active ? "border-ink bg-ink text-white" : "border-line hover:border-ink"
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
            value={query}
            onChange={(event) => setFilter("q", event.target.value)}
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
              {results.length} {results.length === 1 ? "item" : "items"}
            </p>
            {results.length > 0 ? (
              <ProductGrid products={results} />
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
