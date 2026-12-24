import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { CartProvider } from "./context/CartContext.jsx";
import { WishListProvider } from "./context/WishlistContext.jsx";

// A tab left open during a deployment may ask for a page file that has been replaced.
window.addEventListener("vite:preloadError", () => window.location.reload());

createRoot(document.getElementById("root")).render(
  <AuthProvider>
    <WishListProvider>
      <CartProvider>
        <App />
      </CartProvider>
    </WishListProvider>
  </AuthProvider>,
);
