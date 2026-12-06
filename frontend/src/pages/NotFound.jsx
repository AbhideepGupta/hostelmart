import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import Button from "../components/ui/Button";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <Layout>
      <div className="mx-auto max-w-xl px-4 py-24 text-center space-y-5">
        <p className="font-display text-sm font-bold uppercase tracking-widest text-indigo-600">
          404
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
          Page not found
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Button onClick={() => navigate("/")}>Go Home</Button>
          <Button variant="outline" onClick={() => navigate("/posts")}>
            Explore Marketplace
          </Button>
        </div>
      </div>
    </Layout>
  );
}
