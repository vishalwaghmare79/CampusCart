import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { ProductGrid, ProductGridSkeleton } from "../components/ProductCard";
import { ButtonLink } from "../components/ui/Button";
import { LoadError } from "../components/ui/States";
import useCatalog from "../hooks/useCatalog";
import usePageTitle from "../hooks/usePageTitle";
import { imageUrl } from "../utils/images";

const STEPS = [
  { title: "Pay online", text: "Your money is held by CampusCart, not sent to the seller." },
  { title: "Meet on campus", text: "The seller picks a place and time. You check the item in person." },
  { title: "Share your code", text: "Give the seller your 6-digit code. Only then do they get paid." },
];

const PaymentSteps = ({ id, className }) => (
  <section aria-labelledby={id} className={`rounded-xl bg-accent-soft p-6 sm:p-8 ${className}`}>
    <h2 id={id} className="text-xl font-semibold tracking-tight">
      How your payment is protected
    </h2>
    <ol className="mt-5 space-y-4">
      {STEPS.map(({ title, text }, index) => (
        <li key={title} className="grid grid-cols-[1.5rem_1fr]">
          <span className="font-semibold text-accent-strong" aria-hidden="true">
            {index + 1}
          </span>
          <div>
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-0.5 text-ink/80">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  </section>
);

const Home = () => {
  usePageTitle();
  const { status, products, categories, reload } = useCatalog();

  return (
    <div className="page">
      <div className="grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1fr_24rem]">
        <section>
          <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
            Buy and sell used things on campus
          </h1>
          <p className="mt-4 max-w-xl text-lg text-muted">
            Books, gadgets and hostel essentials from students near you. Sellers are paid only after you collect the
            item.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <ButtonLink to="/products">Browse items</ButtonLink>
            <ButtonLink to="/user/dashboard/sell-product" variant="secondary">
              Sell an item
            </ButtonLink>
          </div>
        </section>
        <PaymentSteps id="how" className="hidden lg:block" />
      </div>

      {status === "error" ? (
        <LoadError onRetry={reload}>Items could not be loaded. Check your connection.</LoadError>
      ) : (
        <>
          <section aria-labelledby="latest">
            <div className="mb-5 flex items-end justify-between gap-4">
              <h2 id="latest" className="text-2xl font-semibold tracking-tight">
                Just listed
              </h2>
              <Link
                to="/products"
                className="inline-flex items-center gap-1 py-1 font-medium text-accent hover:underline"
              >
                See all
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </div>
            {status === "loading" ? <ProductGridSkeleton /> : <ProductGrid products={products.slice(0, 8)} />}
          </section>

          {categories.length > 0 && (
            <section aria-labelledby="categories" className="mt-16">
              <h2 id="categories" className="mb-5 text-2xl font-semibold tracking-tight">
                Categories
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((category) => (
                  <li key={category._id}>
                    <Link
                      to={`/products?category=${category._id}`}
                      className="flex items-center gap-4 rounded-xl border border-line p-3 font-medium transition-colors hover:border-ink"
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
        </>
      )}

      <PaymentSteps id="how-mobile" className="mt-16 lg:hidden" />
    </div>
  );
};

export default Home;
