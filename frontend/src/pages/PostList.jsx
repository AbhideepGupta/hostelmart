import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Layout from "../components/Layout";
import ListingCard from "../components/ListingCard";
import ListingDetailModal from "../components/ListingDetailModal";
import Button from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/Modal";
import {
  EmptyState,
  ErrorState,
  ListingSkeletonGrid,
} from "../components/ui/StateViews";
import { useToast } from "../components/ui/toastContext";
import { CloseIcon, PlusIcon, SearchIcon, TagIcon } from "../components/Icons";
import { deletePost, fetchPosts, getErrorMessage } from "../services/api";
import { getToken, getUserIdFromToken } from "../utils/auth";

const PRICE_FILTERS = [
  { id: "all", label: "Any price" },
  { id: "under-500", label: "Under ₹500" },
  { id: "500-2000", label: "₹500 – ₹2,000" },
  { id: "above-2000", label: "Above ₹2,000" },
];

export default function PostList() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchQuery, setSearchQuery] = useState(() => searchParams.get("q") || "");
  const [priceFilter, setPriceFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");

  const [selectedPost, setSelectedPost] = useState(null);
  const [postToDelete, setPostToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const token = getToken();
  const userId = getUserIdFromToken(token);

  useEffect(() => {
    const paramQ = searchParams.get("q") || "";
    setSearchQuery(paramQ);
  }, [searchParams]);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchPosts();
      setPosts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to fetch marketplace listings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleSearchChange = (value) => {
    setSearchQuery(value);
    if (value.trim()) {
      setSearchParams({ q: value }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const clearFilters = () => {
    setSearchQuery("");
    setPriceFilter("all");
    setSortBy("newest");
    setSearchParams({}, { replace: true });
  };

  const filteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = posts.filter((post) => {
      if (query) {
        const titleMatch = (post.title || "").toLowerCase().includes(query);
        const descMatch = (post.description || "").toLowerCase().includes(query);
        const sellerMatch = (post.postedBy?.name || "").toLowerCase().includes(query);
        if (!titleMatch && !descMatch && !sellerMatch) return false;
      }

      const price = Number(post.price);
      if (priceFilter === "under-500" && !(price < 500)) return false;
      if (priceFilter === "500-2000" && !(price >= 500 && price <= 2000)) return false;
      if (priceFilter === "above-2000" && !(price > 2000)) return false;

      return true;
    });

    return filtered.sort((a, b) => {
      if (sortBy === "price-asc") return Number(a.price) - Number(b.price);
      if (sortBy === "price-desc") return Number(b.price) - Number(a.price);
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }, [posts, searchQuery, priceFilter, sortBy]);

  const handleConfirmDelete = async () => {
    if (!postToDelete) return;
    setDeleting(true);
    try {
      await deletePost(postToDelete._id, token);
      setPosts((prev) => prev.filter((post) => post._id !== postToDelete._id));
      showToast("Listing deleted successfully.", "success");
      setPostToDelete(null);
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to delete listing."), "error");
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(searchQuery.trim() || priceFilter !== "all");

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-8 border-b border-slate-200">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Campus Marketplace
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Discover items listed by fellow students across campus.
            </p>
          </div>
          <Button onClick={() => navigate("/create-post")} size="md">
            <PlusIcon className="w-4 h-4" />
            Post an Item
          </Button>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-soft space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <label htmlFor="marketplace-search" className="sr-only">
                Search listings
              </label>
              <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="marketplace-search"
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search by item title, description, or seller name..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 sm:w-52">
              <label htmlFor="sort-select" className="sr-only">
                Sort listings
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="newest">Sort: Newest First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Price filter">
              {PRICE_FILTERS.map((filter) => {
                const active = priceFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setPriceFilter(filter.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-slate-900 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>

            {!loading && !error && (
              <p className="text-xs font-medium text-slate-500 tabular-nums">
                Showing {filteredPosts.length} of {posts.length}{" "}
                {posts.length === 1 ? "listing" : "listings"}
              </p>
            )}
          </div>
        </div>

        {/* Listings Content */}
        <div className="mt-8">
          {loading ? (
            <ListingSkeletonGrid count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadPosts} />
          ) : posts.length === 0 ? (
            <EmptyState
              icon={<TagIcon className="w-6 h-6" />}
              title="No listings available yet"
              description="The marketplace is quiet right now. List an item you no longer need and help out a fellow student."
              action={
                <Button onClick={() => navigate("/create-post")}>
                  <PlusIcon className="w-4 h-4" />
                  Create First Listing
                </Button>
              }
            />
          ) : filteredPosts.length === 0 ? (
            <EmptyState
              icon={<SearchIcon className="w-6 h-6" />}
              title="No matching listings"
              description="Try adjusting your search keywords or clearing your price filter."
              action={
                hasActiveFilters && (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPosts.map((post) => {
                const isOwner = Boolean(
                  userId &&
                    (post.postedBy?._id === userId || post.postedBy === userId),
                );
                return (
                  <ListingCard
                    key={post._id}
                    post={post}
                    isOwner={isOwner}
                    onSelect={setSelectedPost}
                    onDelete={setPostToDelete}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      <ListingDetailModal
        post={selectedPost}
        open={Boolean(selectedPost)}
        onClose={() => setSelectedPost(null)}
        isOwner={Boolean(
          selectedPost &&
            userId &&
            (selectedPost.postedBy?._id === userId ||
              selectedPost.postedBy === userId),
        )}
        onDelete={setPostToDelete}
      />

      <ConfirmDialog
        open={Boolean(postToDelete)}
        onClose={() => !deleting && setPostToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete listing?"
        description={
          postToDelete
            ? `Are you sure you want to permanently remove "${postToDelete.title}"? This action cannot be undone.`
            : ""
        }
        confirmLabel="Delete listing"
        loading={deleting}
      />
    </Layout>
  );
}
