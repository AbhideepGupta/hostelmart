import { Link } from "react-router-dom";
import { BrandMark } from "./Icons";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <BrandMark className="w-8 h-8" />
              <span className="font-display text-lg font-bold text-slate-900">
                HostelMart
              </span>
            </Link>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              The peer-to-peer marketplace built for hostel students. Buy, sell,
              and lend campus essentials safely within your hostel blocks without
              shipping fees or middlemen.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Marketplace
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/posts" className="hover:text-indigo-600 transition-colors">
                  Explore Listings
                </Link>
              </li>
              <li>
                <Link to="/create-post" className="hover:text-indigo-600 transition-colors">
                  Post an Item
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-indigo-600 transition-colors">
                  My Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">
              Account
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/login" className="hover:text-indigo-600 transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-indigo-600 transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} HostelMart. Built for campus communities.</p>
          <p>Always inspect items in person in well-lit campus common areas.</p>
        </div>
      </div>
    </footer>
  );
}
