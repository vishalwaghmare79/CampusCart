import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { Button, ButtonLink } from "../components/ui/Button";
import { EmptyState, LoadError } from "../components/ui/States";
import useCategories from "../hooks/useCategories";
import usePageTitle from "../hooks/usePageTitle";
import useProducts from "../hooks/useProducts";
import { imageUrl } from "../utils/images";

const STEPS = [
  { title: "Pay online", text: "Your money is held by CampusCart, not sent to the seller." },
  { title: "Meet on campus", text: "The seller picks a place and time. You check the item in person." },
  { title: "Share your code", text: "Give the seller your 6-digit code. Only then do they get paid." },
];

const HeroSearch = () => {
  const navigate = useNavigate();

  const handleSubmit = (event) => {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get("q").trim();
    navigate(q ? `/products?${new URLSearchParams({ q })}` : "/products");
  };

  return (
    <form role="search" onSubmit={handleSubmit} className="mt-8 flex max-w-xl gap-2 rounded-xl bg-raised p-2">
      <div className="relative min-w-0 flex-1">
        <Search
          size={20}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
        />
        <input
          type="search"
          name="q"
          aria-label="Search items"
          placeholder="What do you need?"
          className="h-12 w-full rounded-lg bg-transparent pl-10 pr-2 text-ink placeholder:text-muted focus-visible:outline-accent"
        />
      </div>
      <Button type="submit" className="shrink-0">
        Search
      </Button>
    </form>
  );
};

// A picture of the pickup code a buyer gets. The steps below explain it in words.
const CodeTicket = () => (
  <div aria-hidden="true" className="ticket mx-auto w-full max-w-sm rotate-2 rounded-2xl bg-accent p-7 text-white">
    <p className="font-semibold">Your handover code</p>
    <p className="mt-3 flex gap-1.5">
      {"482913".split("").map((digit, index) => (
        <span
          key={index}
          className="grid h-14 flex-1 place-items-center rounded-lg bg-raised text-3xl font-bold text-accent"
        >
          {digit}
        </span>
      ))}
    </p>
    <div className="mt-7 border-t-2 border-dashed border-white/40 pt-6">
      <p className="text-2xl font-bold leading-snug tracking-tight">Check it first. Then share the code.</p>
      <p className="mt-2 text-white/85">The seller is paid when they enter it.</p>
    </div>
  </div>
);

const Home = () => {
  usePageTitle();
  const { status, products, reload } = useProducts({ limit: 8 });
  const categories = useCategories();

  return (
    <>
      <section className="overflow-hidden bg-accent-soft">
        <div className="page grid items-center gap-14 py-14 sm:py-20 lg:grid-cols-[1.25fr_1fr] lg:gap-20 lg:py-24">
          <div>
            <h1 className="text-[2.75rem] font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
              Buy it used. <span className="text-accent">Meet on campus.</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-ink/80">
              Buy books, gadgets and hostel essentials from students near you. Sellers are paid only after you collect
              the item.
            </p>
            <HeroSearch />
            <p className="mt-5 text-ink/80">
              Have something to sell?{" "}
              <Link
                to="/user/dashboard/sell-product"
                className="font-semibold text-accent underline-offset-4 hover:underline"
              >
                List it now
              </Link>
            </p>
          </div>
          <div className="hidden lg:block">
            <CodeTicket />
          </div>
        </div>
      </section>

      <div className="page">
        <section aria-labelledby="latest" className="pt-14">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 id="latest" className="text-3xl font-bold tracking-tight">
              Just listed
            </h2>
            <Link
              to="/products"
              className="inline-flex items-center gap-1 py-1 font-semibold text-accent hover:underline"
            >
              See all
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          {status === "loading" && <ProductGridSkeleton />}
          {status === "error" && (
            <LoadError onRetry={reload}>Items could not be loaded. Check your connection.</LoadError>
          )}
          {status === "ready" &&
            (products.length > 0 ? (
              <ProductGrid products={products} />
            ) : (
              <EmptyState
                title="Nothing listed yet"
                action={<ButtonLink to="/user/dashboard/sell-product">Sell an item</ButtonLink>}
              >
                Items from other students will appear here.
              </EmptyState>
            ))}
        </section>

        {categories.length > 0 && (
          <section aria-labelledby="categories" className="mt-20">
            <h2 id="categories" className="mb-6 text-3xl font-bold tracking-tight">
              Find your thing
            </h2>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => (
                <li key={category._id}>
                  <Link
                    to={`/products?category=${category._id}`}
                    className="flex items-center gap-4 rounded-xl bg-raised p-3 text-lg font-semibold transition-colors hover:bg-accent-soft"
                  >
                    <img
                      src={imageUrl(category.image?.url, 160)}
                      alt=""
                      loading="lazy"
                      className="size-16 rounded-lg bg-surface object-cover"
                    />
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="how" className="mt-20 rounded-2xl bg-accent-soft p-6 sm:p-10">
          <h2 id="how" className="text-3xl font-bold tracking-tight">
            How your payment is protected
          </h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {STEPS.map(({ title, text }, index) => (
              <li key={title}>
                <span
                  aria-hidden="true"
                  className="grid size-10 place-items-center rounded-full bg-accent text-lg text-white font-bold"
                >
                  {index + 1}
                </span>
                <h3 className="mt-4 text-xl font-semibold">{title}</h3>
                <p className="mt-1 text-ink/80">{text}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
};

export default Home;
