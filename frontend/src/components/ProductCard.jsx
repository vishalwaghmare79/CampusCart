import { Link } from "react-router-dom";
import { Heart } from "lucide-react";
import useAuth from "../hooks/useAuth";
import useWishlist from "../hooks/useWishlist";
import { formatRupees } from "../utils/format";
import { imageUrl } from "../utils/images";

const ProductCard = ({ product, eager = false }) => {
  const { auth } = useAuth();
  const { isSaved, toggleWishlist } = useWishlist();
  const { _id, name, price, image, pickupPoint, quantity } = product;
  const saved = isSaved(_id);
  const soldOut = quantity === 0;

  return (
    <article className="group relative">
      <div className="relative aspect-square overflow-hidden rounded-xl bg-surface">
        <img
          src={imageUrl(image?.url, 600)}
          srcSet={[300, 450, 600].map((width) => `${imageUrl(image?.url, width)} ${width}w`).join(", ")}
          sizes="(min-width: 1024px) 265px, (min-width: 768px) 33vw, 50vw"
          alt=""
          loading={eager ? "eager" : "lazy"}
          className={`size-full object-cover mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.02] ${
            soldOut ? "opacity-50" : ""
          }`}
        />
        {soldOut && (
          <span className="absolute bottom-2 left-2 rounded-md bg-raised px-2 py-1 text-sm font-medium">Sold out</span>
        )}
      </div>
      <h3 className="mt-3 font-medium leading-snug">
        {/* The stretched link makes the whole card clickable, with one link for screen readers. */}
        <Link to={`/products/productdetailspage/${_id}`} className="line-clamp-2 after:absolute after:inset-0">
          {name}
        </Link>
      </h3>
      <p className="mt-1 text-lg font-semibold">{formatRupees(price)}</p>
      <p className="mt-0.5 truncate text-sm text-muted">{pickupPoint || "Campus pickup"}</p>
      {auth.user?.role !== 1 && (
        <button
          type="button"
          aria-pressed={saved}
          aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
          onClick={() => toggleWishlist(_id)}
          className="absolute right-2 top-2 grid size-10 place-items-center rounded-full bg-raised hover:text-accent"
        >
          <Heart size={20} strokeWidth={1.75} className={saved ? "fill-accent text-accent" : ""} aria-hidden="true" />
        </button>
      )}
    </article>
  );
};

export const ProductGrid = ({ products }) => (
  <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
    {/* The first row is usually on screen, so its photos load straight away. */}
    {products.map((product, index) => (
      <li key={product._id}>
        <ProductCard product={product} eager={index < 4} />
      </li>
    ))}
  </ul>
);

export const ProductGridSkeleton = ({ count = 8 }) => (
  <div role="status" className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
    <span className="sr-only">Loading items...</span>
    {Array.from({ length: count }, (_, index) => (
      <div key={index} className="animate-pulse" aria-hidden="true">
        <div className="aspect-square rounded-xl bg-surface" />
        <div className="mt-3 h-4 w-3/4 rounded bg-surface" />
        <div className="mt-2 h-5 w-1/3 rounded bg-surface" />
      </div>
    ))}
  </div>
);

export default ProductCard;
