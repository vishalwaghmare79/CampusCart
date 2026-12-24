import PageHeader from "../components/PageHeader";
import ProductCard from "../components/ProductCard";
import { ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/States";
import useWishlist from "../hooks/useWishlist";

const Wishlist = () => {
  const { wishlist } = useWishlist();
  return (
    <>
      <PageHeader title="Wishlist" />
      {wishlist.length === 0 ? (
        <EmptyState title="Nothing saved yet" action={<ButtonLink to="/products">Browse items</ButtonLink>}>
          Tap the heart on an item to keep it here.
        </EmptyState>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3">
          {wishlist.map((item) => (
            <li key={item._id}>
              <ProductCard product={item.productId} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
};

export default Wishlist;
