import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter as Router, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import { Loading } from "./components/ui/States";
import Footer from "./layouts/Footer";
import Navbar from "./layouts/Navbar";
import Home from "./pages/Home";
import AdminProtectedLayout from "./routes/AdminProtectedLayout";
import UserProtectedLayout from "./routes/UserProtectedLayout";

// The home page loads first. Everything else is fetched when it is opened.
const ProductPage = lazy(() => import("./pages/ProductPage"));
const ProductDetailsPage = lazy(() => import("./components/ProductDetailsPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const Unauthorized = lazy(() => import("./pages/Unauthorized"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ManageProducts = lazy(() => import("./components/ManageProducts"));
const ProductForm = lazy(() => import("./components/ProductForm"));
const Orders = lazy(() => import("./user-dashboard/Orders"));
const Sales = lazy(() => import("./user-dashboard/Sales"));
const Wishlist = lazy(() => import("./user-dashboard/Wishlist"));
const Profile = lazy(() => import("./user-dashboard/Profile"));
const ManageCategory = lazy(() => import("./admin-dashboard/ManageCategory"));

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

const App = () => (
  <Router>
    <ScrollToTop />
    <ToastContainer position="top-center" autoClose={4000} hideProgressBar limit={3} />
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/products" element={<ProductPage />} />
            <Route path="/products/productdetailspage/:id" element={<ProductDetailsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/unauthorized" element={<Unauthorized />} />

            <Route path="/user/dashboard" element={<UserProtectedLayout />}>
              <Route index element={<Navigate to="orders" replace />} />
              <Route path="orders" element={<Orders />} />
              <Route path="sales" element={<Sales />} />
              <Route path="manage-products" element={<ManageProducts />} />
              <Route path="sell-product" element={<ProductForm />} />
              <Route path="update-product/:id" element={<ProductForm />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="profile" element={<Profile />} />
            </Route>

            <Route path="/admin/dashboard" element={<AdminProtectedLayout />}>
              <Route index element={<Navigate to="manage-products" replace />} />
              <Route path="manage-products" element={<ManageProducts />} />
              <Route path="update-product/:id" element={<ProductForm />} />
              <Route path="manage-categories" element={<ManageCategory />} />
              <Route path="profile" element={<Profile />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </div>
  </Router>
);

export default App;
