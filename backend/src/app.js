import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import path from "path";
import { fileURLToPath } from "url";
import { authRoutes } from "./routes/authRoutes.js";
import { categoryRoutes } from "./routes/categoryRoute.js";
import { productRoutes } from "./routes/productRoute.js";
import { wishlistRoutes } from "./routes/wishlistRoute.js";
import { orderRoutes } from "./routes/orderRoutes.js";
import { saleRoutes } from "./routes/saleRoutes.js";
import { errorHandler } from "./utils/errorHandler.js";

const WINDOW_MS = 15 * 60 * 1000;

const limiter = (limit) =>
  rateLimit({
    windowMs: WINDOW_MS,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many attempts. Please try again later." },
  });

export const createApp = ({ authLimit = 100, resetLimit = 20 } = {}) => {
  const app = express();

  // The API runs behind one hosting proxy, so rate limits must use the forwarded IP.
  app.set("trust proxy", 1);

  app.use(
    helmet({
      // CSP is off because the page loads Razorpay Checkout and remote product images.
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: "cross-origin" },
      // Razorpay Checkout opens bank pages in a popup. Helmet's default, "same-origin",
      // cuts Checkout off from that popup, so the payment fails on a blank page.
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
      referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    })
  );
  app.use(cors());
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));

  app.use("/api/v1/auth/reset-password", limiter(resetLimit));
  app.use("/api/v1/auth", limiter(authLimit), authRoutes);
  app.use("/api/v1/category", categoryRoutes);
  app.use("/api/v1/product", productRoutes);
  app.use("/api/v1/wishlist", wishlistRoutes);
  app.use("/api/v1/order", orderRoutes);
  app.use("/api/v1/sale", saleRoutes);

  app.use("/api", (req, res) => res.status(404).json({ success: false, message: "Not found" }));

  const publicDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");
  // Built files have a hash in their name, so a changed file always has a new address.
  app.use("/assets", express.static(path.join(publicDir, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
  app.use(express.static(publicDir));
  app.use((req, res) => res.sendFile(path.join(publicDir, "index.html")));

  app.use(errorHandler);
  return app;
};
