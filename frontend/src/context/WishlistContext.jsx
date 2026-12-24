import { useState, createContext, useEffect, useCallback } from "react";
import { toast } from "react-toastify";
import useAuth from "../hooks/useAuth";
import { addToWishlist, fetchWishlist, removeFromWishlist } from "../services/wishlistServices";
import { getErrorMessage } from "../utils/errors";

const WishlistContext = createContext();

export const WishListProvider = ({ children }) => {
  const { auth } = useAuth();
  const { token } = auth;
  const [wishlist, setWishlist] = useState([]);

  const refresh = useCallback(async () => {
    if (!token) {
      setWishlist([]);
      return;
    }
    try {
      const items = await fetchWishlist(token);
      // Items whose listing was deleted come back without a product.
      setWishlist(items.filter((item) => item.productId));
    } catch (error) {
      // An expired login is already reported by AuthContext.
      if (error.response?.status !== 401) toast.error("Your wishlist could not be loaded.");
    }
  }, [token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const isSaved = (productId) => wishlist.some((item) => item.productId._id === productId);

  const toggleWishlist = async (productId) => {
    if (!token) {
      toast.info("Log in to save items.");
      return;
    }
    const saved = wishlist.find((item) => item.productId._id === productId);
    try {
      if (saved) await removeFromWishlist(saved._id);
      else await addToWishlist(productId);
      await refresh();
    } catch (error) {
      toast.error(getErrorMessage(error, "Your wishlist could not be updated."));
    }
  };

  return <WishlistContext.Provider value={{ wishlist, isSaved, toggleWishlist }}>{children}</WishlistContext.Provider>;
};

export { WishlistContext };
