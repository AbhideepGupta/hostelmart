import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import ListingCard from "../components/ListingCard";
import ListingDetailModal from "../components/ListingDetailModal";
import Button from "../components/ui/Button";
import {
  EmptyState,
  ErrorState,
  ListingSkeletonGrid,
} from "../components/ui/StateViews";
import {
  ArrowRightIcon,
  BikeIcon,
  BookOpenIcon,
  LampIcon,
  LaptopIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TagIcon,
  UsersIcon,
} from "../components/Icons";
import { fetchPosts, getErrorMessage } from "../services/api";
import { getToken, getUserIdFromToken } from "../utils/auth";

const CAMPUS_CATEGORIES = [
  {
    name: "Textbooks & Notes",
    description: "Semester books, lab manuals, and reference guides",
    query: "book",
    icon: BookOpenIcon,
    accent: "bg-indigo-50 text-indigo-600",
  },
  {
    name: "Electronics & Gear",
    description: "Calculators, monitors, headphones, and chargers",
    query: "laptop",
    icon: LaptopIcon,
    accent: "bg-sky-50 text-sky-600",
  },
  {
    name: "Room Essentials",
    description: "Study lamps, kettles, organizers, and bedding",
    query: "lamp",
    icon: LampIcon,
    accent: "bg-amber-50 text-amber-600",
  },
  {
    name: "Cycles & Mobility",
    description: "Campus bicycles, locks, helmets, and accessories",
    query: "cycle",
    icon: BikeIcon,
    accent: "bg-teal-50 text-teal-600",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "List in under a minute",
    description:
      "Snap a photo, set a fair student price for selling or lending, and publish straight to your campus feed.",
  },
  {
    step: "02",
    title: "Browse & connect locally",
    description:
      "Search items available across nearby hostel blocks without dealing with strangers or shipping delays.",
  },
  {
    step: "03",
    title: "Meet on campus & trade",
    description:
      "Inspect the item in person at your hostel common area and complete the exchange hassle-free.",
  },
];

export default function Home() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedPost, setSelectedPost] = useState(null);

  const token = getToken();
  const currentUserId = getUserIdFromToken(token);

  const loadRecentPosts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchPosts();
      const sorted = [...(Array.isArray(data) ? data : [])].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      );
      setPosts(sorted.slice(0, 6));
    } catch (err) {
      setError(getErrorMessage(err, "Could not load recent listings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecentPosts();
  }, [loadRecentPosts]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/posts?q=${encodeURIComponent(trimmed)}` : "/posts");
  };

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-gradient-to-b from-indigo-50/70 via-white to-white"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 mb-6">
              <SparklesIcon className="w-3.5 h-3.5" />
              Built exclusively for campus &amp; hostel life
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              Buy, sell, and lend items{" "}
              <span className="text-indigo-600">right inside your hostel</span>
            </h1>

            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              HostelMart connects students across campus to trade textbooks,
              electronics, room essentials, and cycles—fast, affordable, and
              with zero shipping friction.
            </p>

            {/* Hero Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 mx-auto max-w-xl flex flex-col sm:flex-row gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-soft-lg"
            >
              <label htmlFor="hero-search" className="sr-only">
                Search campus listings
              </label>
              <div className="relative flex-1 flex items-center">
                <SearchIcon className="w-5 h-5 text-slate-400 ml-3 shrink-0" />
                <input
                  id="hero-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search calculators, study lamps, textbooks, cycles..."
                  className="w-full bg-transparent px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <Button type="submit" size="md" className="sm:px-6">
                Search
              </Button>
            </form>

            {/* Hero CTAs */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => navigate("/posts")}
              >
                Explore Marketplace
                <ArrowRightIcon className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => navigate("/create-post")}
              >
                <PlusIcon className="w-4 h-4" />
                Start Selling
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Browse by campus category
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Jump straight to the essentials students look for every semester.
            </p>
          </div>
          <Link
            to="/posts"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all listings
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CAMPUS_CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <Link
                key={category.name}
                to={`/posts?q=${encodeURIComponent(category.query)}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-soft-lg"
              >
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${category.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors">
                  {category.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {category.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recently Added Real Listings */}
      <section className="border-y border-slate-200 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Recently added on campus
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Live listings posted by students across your hostel community.
              </p>
            </div>
            <Button variant="outline" onClick={() => navigate("/posts")}>
              Browse all
              <ArrowRightIcon className="w-4 h-4" />
            </Button>
          </div>

          {loading ? (
            <ListingSkeletonGrid count={3} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadRecentPosts} />
          ) : posts.length === 0 ? (
            <EmptyState
              icon={<TagIcon className="w-6 h-6" />}
              title="No listings posted yet"
              description="Be the first student to list an item for sale or lending on HostelMart."
              action={
                <Button onClick={() => navigate("/create-post")}>
                  <PlusIcon className="w-4 h-4" />
                  Post the first item
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.map((post) => (
                <ListingCard
                  key={post._id}
                  post={post}
                  isOwner={Boolean(
                    currentUserId &&
                      (post.postedBy?._id === currentUserId ||
                        post.postedBy === currentUserId),
                  )}
                  onSelect={setSelectedPost}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            How HostelMart works
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Designed for quick dorm-to-dorm handovers with zero clutter.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_IT_WORKS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-soft"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 font-display text-xs font-bold text-indigo-700">
                {item.step}
              </span>
              <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Trust & Community Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl border border-slate-200 bg-slate-900 px-6 py-10 sm:px-10 sm:py-12 text-white">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-200">
                <ShieldCheckIcon className="w-4 h-4" />
                Campus-First Community
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Safer, simpler trade among hostel peers
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                Skip unverified classifieds and expensive shipping. Every trade
                happens within walking distance so you can inspect items
                before paying and support sustainable reuse on campus.
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <UsersIcon className="w-5 h-5 text-indigo-300" />
                <p className="mt-2.5 text-sm font-semibold">Peer-to-Peer</p>
                <p className="mt-1 text-xs text-slate-400">
                  Direct exchange with fellow hostel residents.
                </p>
              </div>
              <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
                <ShieldCheckIcon className="w-5 h-5 text-teal-300" />
                <p className="mt-2.5 text-sm font-semibold">Inspect First</p>
                <p className="mt-1 text-xs text-slate-400">
                  Meet in campus common areas before buying.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <ListingDetailModal
        post={selectedPost}
        open={Boolean(selectedPost)}
        onClose={() => setSelectedPost(null)}
        isOwner={Boolean(
          selectedPost &&
            currentUserId &&
            (selectedPost.postedBy?._id === currentUserId ||
              selectedPost.postedBy === currentUserId),
        )}
      />
    </Layout>
  );
}
