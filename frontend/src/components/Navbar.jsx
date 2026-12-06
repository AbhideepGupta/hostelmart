import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { clearToken, getToken } from "../utils/auth";
import { BrandMark, CloseIcon, LogOutIcon, MenuIcon, PlusIcon } from "./Icons";
import Button from "./ui/Button";
import { useToast } from "./ui/toastContext";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(() => Boolean(getToken()));

  useEffect(() => {
    const syncAuth = () => setLoggedIn(Boolean(getToken()));
    window.addEventListener("auth-change", syncAuth);
    window.addEventListener("storage", syncAuth);
    syncAuth();
    return () => {
      window.removeEventListener("auth-change", syncAuth);
      window.removeEventListener("storage", syncAuth);
    };
  }, [location.pathname]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    clearToken();
    setMobileOpen(false);
    showToast("You have been logged out.", "info");
    navigate("/login");
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? "bg-indigo-50 text-indigo-700"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 shrink-0 group"
          >
            <BrandMark className="w-9 h-9 transition-transform duration-150 group-hover:scale-105" />
            <div className="flex flex-col">
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 leading-none">
                HostelMart
              </span>
              <span className="text-[11px] font-medium text-slate-500 leading-tight hidden sm:block">
                Campus Marketplace
              </span>
            </div>
          </Link>

          {/* Desktop Center Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/posts" className={navLinkClass}>
              Explore
            </NavLink>
            <NavLink to="/create-post" className={navLinkClass}>
              Sell / Lend
            </NavLink>
            {loggedIn && (
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
            )}
          </nav>

          {/* Desktop Auth Actions */}
          <div className="hidden md:flex items-center gap-2.5">
            {loggedIn ? (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate("/create-post")}
                >
                  <PlusIcon className="w-4 h-4" />
                  Post Item
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLogout}
                >
                  <LogOutIcon className="w-4 h-4" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors"
                >
                  Log in
                </Link>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate("/register")}
                >
                  Register
                </Button>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden inline-flex items-center justify-center rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            {mobileOpen ? (
              <CloseIcon className="w-6 h-6" />
            ) : (
              <MenuIcon className="w-6 h-6" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-soft-lg">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/posts" className={navLinkClass}>
              Explore Marketplace
            </NavLink>
            <NavLink to="/create-post" className={navLinkClass}>
              Sell / Lend Item
            </NavLink>
            {loggedIn && (
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
            )}
          </nav>

          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {loggedIn ? (
              <Button
                variant="outline"
                className="w-full justify-center"
                onClick={handleLogout}
              >
                <LogOutIcon className="w-4 h-4" />
                Logout
              </Button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() => navigate("/login")}
                >
                  Log in
                </Button>
                <Button
                  variant="primary"
                  onClick={() => navigate("/register")}
                >
                  Register
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
