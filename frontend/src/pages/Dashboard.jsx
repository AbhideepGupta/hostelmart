import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import EditListingModal from "../components/EditListingModal";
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
import { ArrowRightIcon, PlusIcon, TagIcon } from "../components/Icons";
import {
  deletePost,
  fetchDashboard,
  fetchMyPosts,
  getErrorMessage,
} from "../services/api";
import { clearToken, getToken } from "../utils/auth";
import { formatPrice, getInitials } from "../utils/format";

export default function Dashboard() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [user, setUser] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");

  const [myPosts, setMyPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState("");

  const [selectedPost, setSelectedPost] = useState(null);
  const [postToEdit, setPostToEdit] = useState(null);
  const [postToDelete, setPostToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDashboardData = useCallback(async () => {
    const token = getToken();
    if (!token) {
      navigate("/login");
      return;
    }

    setProfileLoading(true);
    setProfileError("");
    setPostsLoading(true);
    setPostsError("");

    try {
      const dashRes = await fetchDashboard(token);
      setUser(dashRes?.user || dashRes);
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        clearToken();
        showToast("Session expired. Please sign in again.", "error");
        navigate("/login");
        return;
      }
      setProfileError(
        getErrorMessage(err, "Unable to load your profile information."),
      );
    } finally {
      setProfileLoading(false);
    }

    try {
      const postsData = await fetchMyPosts(token);
      const sorted = [...(Array.isArray(postsData) ? postsData : [])].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      );
      setMyPosts(sorted);
    } catch (err) {
      setPostsError(getErrorMessage(err, "Unable to load your listings."));
    } finally {
      setPostsLoading(false);
    }
  }, [navigate, showToast]);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const totalValue = useMemo(
    () => myPosts.reduce((sum, p) => sum + (Number(p.price) || 0), 0),
    [myPosts],
  );

  const handleConfirmDelete = async () => {
    if (!postToDelete) return;
    const token = getToken();
    if (!token) {
      navigate("/login");
      return;
    }

    setDeleting(true);
    try {
      await deletePost(postToDelete._id, token);
      setMyPosts((prev) => prev.filter((p) => p._id !== postToDelete._id));
      showToast("Listing deleted successfully.", "success");
      setPostToDelete(null);
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to delete listing."), "error");
    } finally {
      setDeleting(false);
    }
  };

  const handlePostUpdated = async (updatedPost) => {
    if (updatedPost?._id) {
      setMyPosts((prev) =>
        prev.map((p) => (p._id === updatedPost._id ? updatedPost : p)),
      );
    }
    const token = getToken();
    if (!token) return;
    try {
      const refreshed = await fetchMyPosts(token);
      const sorted = [...(Array.isArray(refreshed) ? refreshed : [])].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      );
      setMyPosts(sorted);
    } catch {
      // Keep optimistic updated item if background refresh fails
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {/* Profile & Welcome Header */}
        {profileLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-soft animate-pulse">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl bg-slate-200" />
                <div className="space-y-2">
                  <div className="h-6 w-48 rounded bg-slate-200" />
                  <div className="h-4 w-36 rounded bg-slate-100" />
                </div>
              </div>
              <div className="flex gap-3">
                <div className="h-10 w-36 rounded-xl bg-slate-200" />
                <div className="h-10 w-36 rounded-xl bg-slate-100" />
              </div>
            </div>
          </div>
        ) : profileError ? (
          <ErrorState
            title="Could not load dashboard"
            message={profileError}
            onRetry={loadDashboardData}
          />
        ) : user ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-soft">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 font-display text-lg font-bold text-white shadow-sm">
                  {getInitials(user.name)}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                    Student Dashboard
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 truncate">
                    Welcome back, {user.name || "Student"}
                  </h1>
                  <p className="text-sm text-slate-600 truncate">{user.email}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Button
                  variant="outline"
                  onClick={() => navigate("/posts")}
                >
                  Explore Marketplace
                  <ArrowRightIcon className="w-4 h-4" />
                </Button>
                <Button
                  variant="primary"
                  onClick={() => navigate("/create-post")}
                >
                  <PlusIcon className="w-4 h-4" />
                  Create New Post
                </Button>
              </div>
            </div>

            {/* Stats Row */}
            <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-4 py-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Your Active Listings
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {postsLoading ? "—" : myPosts.length}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-4 py-3.5">
                <p className="text-xs font-medium text-slate-500">
                  Total Listed Value
                </p>
                <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {postsLoading ? "—" : formatPrice(totalValue)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/70 px-4 py-3.5">
                <p className="text-xs font-medium text-slate-500">Account Email</p>
                <p className="mt-1 text-sm font-semibold text-slate-800 truncate">
                  {user.email || "Verified Campus Account"}
                </p>
              </div>
            </div>
          </section>
        ) : null}

        {/* My Listings Section */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                My Listings
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Items you have posted for sale or lending on HostelMart.
              </p>
            </div>
          </div>

          {postsLoading ? (
            <ListingSkeletonGrid count={3} />
          ) : postsError ? (
            <ErrorState message={postsError} onRetry={loadDashboardData} />
          ) : myPosts.length === 0 ? (
            <EmptyState
              icon={<TagIcon className="w-6 h-6" />}
              title="You haven't posted any items yet"
              description="Have textbooks, electronics, or hostel gear lying around? List your first item in under a minute."
              action={
                <Button onClick={() => navigate("/create-post")}>
                  <PlusIcon className="w-4 h-4" />
                  Post Your First Item
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {myPosts.map((post) => (
                <ListingCard
                  key={post._id}
                  post={post}
                  isOwner
                  sellerFallbackName={user?.name}
                  onSelect={(item) =>
                    setSelectedPost({
                      ...item,
                      postedBy:
                        typeof item.postedBy === "object" && item.postedBy !== null
                          ? item.postedBy
                          : { name: user?.name, email: user?.email },
                    })
                  }
                  onEdit={setPostToEdit}
                  onDelete={setPostToDelete}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <ListingDetailModal
        post={selectedPost}
        open={Boolean(selectedPost)}
        onClose={() => setSelectedPost(null)}
        isOwner
        onEdit={setPostToEdit}
        onDelete={setPostToDelete}
      />

      <EditListingModal
        post={postToEdit}
        open={Boolean(postToEdit)}
        onClose={() => setPostToEdit(null)}
        onUpdated={handlePostUpdated}
      />

      <ConfirmDialog
        open={Boolean(postToDelete)}
        onClose={() => !deleting && setPostToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete your listing?"
        description={
          postToDelete
            ? `Are you sure you want to remove "${postToDelete.title}" from HostelMart?`
            : ""
        }
        confirmLabel="Delete listing"
        loading={deleting}
      />
    </Layout>
  );
}
