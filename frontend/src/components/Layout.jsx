import Navbar from "./Navbar";
import Footer from "./Footer";

export default function Layout({ children, showFooter = true }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <main className="flex-1">{children}</main>
      {showFooter && <Footer />}
    </div>
  );
}
