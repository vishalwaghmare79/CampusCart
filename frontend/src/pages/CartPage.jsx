import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Minus, Plus } from "lucide-react";
import { Button, ButtonLink } from "../components/ui/Button";
import { EmptyState } from "../components/ui/States";
import useAuth from "../hooks/useAuth";
import useCart from "../hooks/useCart";
import usePageTitle from "../hooks/usePageTitle";
import { createOrder, verifyPayment } from "../services/orderService";
import { getProductsByIds } from "../services/productService";
import { getErrorMessage } from "../utils/errors";
import { formatRupees } from "../utils/format";
import { imageUrl } from "../utils/images";
import { loadRazorpay } from "../utils/razorpay";

const stepButton = "grid size-10 place-items-center rounded-lg hover:bg-surface disabled:opacity-35";

const CartItem = ({ item, onQuantity, onRemove }) => {
  const soldOut = item.stock === 0;
  return (
    <li className="flex gap-4 border-b border-line py-5">
      <img
        src={imageUrl(item.image?.url, 240)}
        alt=""
        className="size-24 shrink-0 rounded-lg bg-surface object-cover sm:size-28"
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex justify-between gap-4">
          <Link
            to={`/products/productdetailspage/${item._id}`}
            className="font-medium underline-offset-4 hover:underline"
          >
            {item.name}
          </Link>
          <p className="shrink-0 font-semibold">{formatRupees(item.price * item.quantity)}</p>
        </div>
        {soldOut && <p className="mt-1 text-sm font-medium text-danger">Sold out. Remove it to continue.</p>}
        <div className="mt-auto flex items-center justify-between pt-3">
          {soldOut ? (
            <span />
          ) : (
            <div className="flex items-center rounded-lg border border-line">
              <button
                type="button"
                aria-label={`One less ${item.name}`}
                disabled={item.quantity <= 1}
                onClick={() => onQuantity(item._id, item.quantity - 1)}
                className={stepButton}
              >
                <Minus size={16} aria-hidden="true" />
              </button>
              <span aria-label="Quantity" className="w-7 text-center font-medium">
                {item.quantity}
              </span>
              <button
                type="button"
                aria-label={`One more ${item.name}`}
                disabled={item.quantity >= item.stock}
                onClick={() => onQuantity(item._id, item.quantity + 1)}
                className={stepButton}
              >
                <Plus size={16} aria-hidden="true" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => onRemove(item._id)}
            className="px-2 py-2 text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
          >
            Remove<span className="sr-only"> {item.name}</span>
          </button>
        </div>
      </div>
    </li>
  );
};

const CartPage = () => {
  usePageTitle("Cart");
  const navigate = useNavigate();
  const { auth } = useAuth();
  const { cart, setQuantity, removeFromCart, clearCart, syncCart } = useCart();
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    const ids = cart.map((item) => item._id);
    if (ids.length === 0) return;
    getProductsByIds(ids).then((res) => {
      if (res.success) syncCart(res.products, ids);
    });
    // Once per visit is enough. The API checks prices and stock again at payment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncCart]);

  const total = cart.reduce((sum, item) => (item.stock === 0 ? sum : sum + item.price * item.quantity), 0);
  const hasSoldOut = cart.some((item) => item.stock === 0);

  const confirmPayment = async (response) => {
    try {
      const result = await verifyPayment(
        {
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        },
        auth.token,
      );
      toast.success(result.message);
      clearCart();
      navigate("/user/dashboard/orders");
    } catch (error) {
      toast.error(getErrorMessage(error, "Your payment could not be confirmed. Check My orders before paying again."));
    } finally {
      setPaying(false);
    }
  };

  const handleCheckout = async () => {
    setPaying(true);
    try {
      const items = cart.map((item) => ({ productId: item._id, quantity: item.quantity }));
      const [Razorpay, { order }] = await Promise.all([loadRazorpay(), createOrder(items, auth.token)]);
      new Razorpay({
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        order_id: order.id,
        name: "CampusCart",
        description: "Held until you collect the item",
        prefill: { name: auth.user.name, email: auth.user.email },
        theme: { color: "#0b6b4f" },
        handler: confirmPayment,
        modal: { ondismiss: () => setPaying(false) },
      }).open();
    } catch (error) {
      toast.error(getErrorMessage(error, "Checkout could not be opened. Please try again."));
      setPaying(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="page py-10">
        <h1 className="mb-6 text-3xl font-bold tracking-tight">Cart</h1>
        <EmptyState title="Your cart is empty" action={<ButtonLink to="/products">Browse items</ButtonLink>}>
          Items you add will wait here until you are ready to pay.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="page py-8 sm:py-10">
      <h1 className="text-3xl font-bold tracking-tight">Cart</h1>
      <div className="mt-4 grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
        <ul>
          {cart.map((item) => (
            <CartItem key={item._id} item={item} onQuantity={setQuantity} onRemove={removeFromCart} />
          ))}
        </ul>

        <section
          aria-labelledby="summary"
          className="self-start rounded-xl border border-line bg-raised p-6 lg:sticky lg:top-24"
        >
          <h2 id="summary" className="sr-only">
            Summary
          </h2>
          <p className="flex items-baseline justify-between">
            <span className="font-medium">Total</span>
            <span className="text-2xl font-bold">{formatRupees(total)}</span>
          </p>
          {auth.user?.role === 1 ? (
            <p className="mt-5 text-muted">Admin accounts cannot buy items. Log in with a student account.</p>
          ) : auth.user ? (
            <Button className="mt-5 w-full" onClick={handleCheckout} disabled={paying || hasSoldOut}>
              {paying ? "Opening checkout..." : `Pay ${formatRupees(total)}`}
            </Button>
          ) : (
            <ButtonLink to="/login" state={{ from: "/cart" }} className="mt-5 w-full">
              Log in to pay
            </ButtonLink>
          )}
          <ol className="mt-6 list-decimal space-y-2 border-t border-line pl-5 pt-5 text-sm text-muted">
            <li>Your money is held, not sent to the seller.</li>
            <li>The seller suggests a place and time on campus.</li>
            <li>Check the item, then share your 6-digit code to release the payment.</li>
          </ol>
        </section>
      </div>
    </div>
  );
};

export default CartPage;
