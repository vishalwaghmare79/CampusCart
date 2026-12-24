import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Heart, Home, LayoutGrid, Plus, ShoppingBag, User } from "lucide-react";
import useAuth from "../hooks/useAuth";
import useCart from "../hooks/useCart";
import useWishlist from "../hooks/useWishlist";
import { buttonStyles } from "../components/ui/buttonStyles";

const Count = ({ value }) =>
  value > 0 && (
    <span className="absolute -right-1.5 -top-1.5 min-w-4.5 rounded-full bg-accent px-1 text-center text-xs font-semibold leading-4.5 text-white">
      {value}
    </span>
  );

const IconLink = ({ to, label, count = 0, icon: Icon, className = "" }) => (
  <NavLink
    to={to}
    aria-label={count ? `${label}, ${count} ${count === 1 ? "item" : "items"}` : label}
    className={({ isActive }) =>
      `grid size-11 place-items-center rounded-lg hover:bg-raised/70 ${isActive ? "text-accent" : ""} ${className}`
    }
  >
    <span className="relative">
      <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
      <Count value={count} />
    </span>
  </NavLink>
);

const AccountMenu = ({ user, onLogout }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const itemClass = "block w-full px-4 py-2.5 text-left hover:bg-surface";

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !ref.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative hidden md:block">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 items-center gap-2 rounded-lg px-3 font-medium hover:bg-raised/70"
      >
        <User size={20} strokeWidth={1.75} aria-hidden="true" />
        <span className="max-w-32 truncate">{user.name}</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-1 w-48 overflow-hidden rounded-lg border border-line bg-raised py-1 text-ink">
          {user.role !== 1 && (
            <Link to="/user/dashboard" onClick={() => setOpen(false)} className={itemClass}>
              My account
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className={itemClass}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
};

const Tab = ({ to, label, icon: Icon, end, state }) => (
  <NavLink
    to={to}
    end={end}
    state={state}
    className={({ isActive }) =>
      `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${
        isActive ? "text-accent" : "text-muted"
      }`
    }
  >
    <Icon size={22} strokeWidth={1.75} aria-hidden="true" />
    {label}
  </NavLink>
);

const Navbar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { auth, logout } = useAuth();
  const { wishlist } = useWishlist();
  const { cart } = useCart();

  const { user } = auth;
  const isAdmin = user?.role === 1;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const loginState = { from: pathname };
  const textLink = ({ isActive }) =>
    `rounded-lg px-3 py-2 font-medium hover:bg-raised/70 ${isActive ? "text-accent" : ""}`;

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-raised focus:px-4 focus:py-2"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-40 bg-accent-soft">
        <div className="page flex h-16 items-center gap-2">
          <Link to={isAdmin ? "/admin/dashboard" : "/"} className="mr-4 text-xl font-extrabold tracking-tight">
            Campus<span className="text-accent">Cart</span>
          </Link>
          {isAdmin ? (
            <span className="font-medium text-muted">Admin</span>
          ) : (
            <nav aria-label="Main" className="hidden gap-1 md:flex">
              <NavLink to="/products" className={textLink}>
                Browse
              </NavLink>
              <NavLink to="/user/dashboard/sell-product" className={textLink}>
                Sell an item
              </NavLink>
            </nav>
          )}
          <div className="ml-auto flex items-center gap-1">
            {user && !isAdmin && (
              <IconLink to="/user/dashboard/wishlist" label="Wishlist" count={wishlist.length} icon={Heart} />
            )}
            {!isAdmin && <IconLink to="/cart" label="Cart" count={cartCount} icon={ShoppingBag} />}
            {user ? (
              <AccountMenu user={user} onLogout={handleLogout} />
            ) : (
              <div className="ml-2 hidden gap-2 md:flex">
                <Link to="/login" state={loginState} className={buttonStyles("quiet")}>
                  Log in
                </Link>
                <Link to="/register" className={buttonStyles("primary")}>
                  Sign up
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* The dashboard has its own tabs, so admins do not need these. */}
      {!isAdmin && (
        <nav
          aria-label="Quick links"
          className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-raised pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          <Tab to="/" end label="Home" icon={Home} />
          <Tab to="/products" label="Browse" icon={LayoutGrid} />
          <Tab to="/user/dashboard/sell-product" label="Sell" icon={Plus} />
          {user ? (
            <Tab to="/user/dashboard/orders" label="Account" icon={User} />
          ) : (
            <Tab to="/login" state={loginState} label="Log in" icon={User} />
          )}
        </nav>
      )}
    </>
  );
};

export default Navbar;
