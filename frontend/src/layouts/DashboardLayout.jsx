import { Suspense } from "react";
import { NavLink, Outlet } from "react-router-dom";
import useAuth from "../hooks/useAuth";
import { Loading } from "../components/ui/States";

const linkClass = ({ isActive }) =>
  `flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 font-medium transition-colors md:rounded-lg md:border-b-0 ${
    isActive
      ? "border-accent text-accent md:bg-accent-soft md:text-accent-strong"
      : "border-transparent hover:bg-surface"
  }`;

// One layout for students and admins. The menu is a row of tabs on phones and a side list on larger screens.
const DashboardLayout = ({ label, links }) => {
  const { logout } = useAuth();
  return (
    <div className="page md:grid md:grid-cols-[12rem_1fr] md:gap-12 md:py-10">
      <nav aria-label={label}>
        <ul className="no-scrollbar -mx-4 flex overflow-x-auto border-b border-line px-1 sm:-mx-6 sm:px-3 md:sticky md:top-24 md:mx-0 md:flex-col md:gap-1 md:border-0 md:px-0">
          {links.map(({ to, text }) => (
            <li key={to} className="shrink-0">
              <NavLink to={to} className={linkClass}>
                {text}
              </NavLink>
            </li>
          ))}
          <li className="shrink-0 md:hidden">
            <button type="button" onClick={logout} className="min-h-11 whitespace-nowrap px-3 font-medium text-muted">
              Log out
            </button>
          </li>
        </ul>
      </nav>
      <div className="min-w-0 py-8 md:py-0">
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
};

export default DashboardLayout;
