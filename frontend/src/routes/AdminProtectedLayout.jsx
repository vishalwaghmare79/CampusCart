import { Navigate, useLocation } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import DashboardLayout from "../layouts/DashboardLayout";

const LINKS = [
  { to: "manage-products", text: "Listings" },
  { to: "manage-categories", text: "Categories" },
  { to: "profile", text: "Profile" },
];

const AdminProtectedLayout = () => {
  const { auth } = useAuth();
  const { pathname } = useLocation();

  if (!auth.user) return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (auth.user.role !== 1) return <Navigate to="/unauthorized" replace />;
  return <DashboardLayout label="Admin" links={LINKS} />;
};

export default AdminProtectedLayout;
