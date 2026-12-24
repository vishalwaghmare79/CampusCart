import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import DashboardLayout from "../layouts/DashboardLayout";

const LINKS = [
  { to: "orders", text: "My orders" },
  { to: "sales", text: "My sales" },
  { to: "manage-products", text: "My listings" },
  { to: "wishlist", text: "Wishlist" },
  { to: "profile", text: "Profile" },
];

const UserProtectedLayout = () => {
  const { auth } = useAuth();
  const { pathname } = useLocation();

  if (!auth.user) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (auth.user.role === 1) return <Navigate to="/admin/dashboard" replace />;
  return <DashboardLayout label="Account" links={LINKS} />;
};

export default UserProtectedLayout;
