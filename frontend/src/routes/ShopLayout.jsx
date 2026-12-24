import { Navigate, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth";

// Shopping and log-in pages. Admins only manage the site, so they always go to their dashboard.
const ShopLayout = () => {
  const { auth } = useAuth();
  return auth.user?.role === 1 ? <Navigate to="/admin/dashboard" replace /> : <Outlet />;
};

export default ShopLayout;
