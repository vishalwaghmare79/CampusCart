import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Heart, MapPin, ShieldCheck } from "lucide-react";
import useAuth from "../hooks/useAuth";
import useCart from "../hooks/useCart";
import usePageTitle from "../hooks/usePageTitle";
import useProducts from "../hooks/useProducts";
import useWishlist from "../hooks/useWishlist";
import { getProductById } from "../services/productService";
import { formatRupees } from "../utils/format";
import { imageUrl } from "../utils/images";
import { ProductGrid } from "./ProductCard";
import { Button, ButtonLink } from "./ui/Button";
import { EmptyState, Loading, LoadError } from "./ui/States";

const SimilarItems = ({ product }) => {
  const { products } = useProducts({ category: product.category._id, limit: 5 });
  const others = products.filter((item) => item._id !== product._id).slice(0, 4);
  if (others.length === 0) return null;

  return (
    <section aria-labelledby="similar" className="mt-16 border-t border-line pt-10">
      <h2 id="similar" className="mb-6 text-2xl font-bold tracking-tight">
        More in {product.category.name}
      </h2>
      <ProductGrid products={others} />
    </section>
  );
};

const ProductDetailsPage = () => {
  const { id } = useParams();
  const { auth } = useAuth();
  const { cart, addToCart } = useCart();
  const { isSaved, toggleWishlist } = useWishlist();
  const [state, setState] = useState({ status: "loading" });
  const { status, product } = state;
  usePageTitle(product?.name);

  const load = useCallback(async () => {
    setState({ status: "loading" });
    const res = await getProductById(id, auth.token);
    setState(res.success ? { status: "ready", product: res.product } : { status: "error" });
  }, [id, auth.token]);

  useEffect(() => {
    load();
  }, [load]);

  if (status === "loading") return <Loading label="Loading item" />;
  if (status === "error" || !product) {
    return (
      <div className="page py-12">
        {status === "error" ? (
          <LoadError onRetry={load}>This item could not be loaded.</LoadError>
        ) : (
          <EmptyState
            heading="h1"
            title="This item is no longer listed"
            action={<ButtonLink to="/products">Browse items</ButtonLink>}
          />
        )}
      </div>
    );
  }

  const soldOut = product.quantity === 0;
  const isOwner = auth.user && product.createdBy === auth.user.id;
  const isAdmin = auth.user?.role === 1;
  const inCart = cart.some((item) => item._id === product._id);
  const saved = isSaved(product._id);

  const handleAddToCart = () => {
    if (addToCart(product)) toast.success("Added to your cart");
    else toast.info("Your cart already has all the available stock.");
  };

  return (
    <div className="page py-6 sm:py-10">
      <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
        <div className="-mx-4 aspect-square overflow-hidden bg-surface sm:mx-0 sm:rounded-xl">
          <img
            src={imageUrl(product.image?.url, 1200)}
            alt={product.name}
            className="size-full object-cover mix-blend-multiply"
          />
        </div>

        <div>
          {product.category && (
            <Link
              to={`/products?category=${product.category._id}`}
              className="text-sm font-medium text-muted underline-offset-4 hover:underline"
            >
              {product.category.name}
            </Link>
          )}
          <h1 className="mt-1 text-3xl font-bold leading-tight tracking-tight">{product.name}</h1>
          <p className="mt-3 text-2xl font-semibold">{formatRupees(product.price)}</p>
          <p className="mt-1 text-muted">{soldOut ? "Sold out" : `${product.quantity} available`}</p>

          <p className="mt-6 max-w-prose whitespace-pre-line leading-relaxed">{product.description}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            {isOwner ? (
              <ButtonLink to={`/user/dashboard/update-product/${product._id}`} variant="secondary">
                Edit your listing
              </ButtonLink>
            ) : (
              <>
                <Button onClick={handleAddToCart} disabled={soldOut} className="flex-1 sm:flex-none sm:px-10">
                  {soldOut ? "Sold out" : "Add to cart"}
                </Button>
                {!isAdmin && (
                  <Button variant="secondary" aria-pressed={saved} onClick={() => toggleWishlist(product._id)}>
                    <Heart
                      size={20}
                      strokeWidth={1.75}
                      className={saved ? "fill-accent text-accent" : ""}
                      aria-hidden="true"
                    />
                    {saved ? "Saved" : "Save"}
                  </Button>
                )}
              </>
            )}
          </div>
          {inCart && (
            <Link to="/cart" className="mt-4 inline-block py-1 font-medium text-accent hover:underline">
              View cart
            </Link>
          )}

          <ul className="mt-8 space-y-4 border-t border-line pt-6">
            <li className="flex gap-3">
              <MapPin size={22} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
              <span>
                <span className="block font-medium">Campus pickup</span>
                <span className="text-muted">
                  {product.pickupPoint || "The seller suggests a place and time after you pay."}
                </span>
              </span>
            </li>
            <li className="flex gap-3">
              <ShieldCheck size={22} strokeWidth={1.75} className="shrink-0 text-accent" aria-hidden="true" />
              <span>
                <span className="block font-medium">Protected payment</span>
                <span className="text-muted">
                  The seller is paid only after you check the item and share your code.
                </span>
              </span>
            </li>
          </ul>
        </div>
      </div>
      {product.category && <SimilarItems key={product._id} product={product} />}
    </div>
  );
};

export default ProductDetailsPage;
