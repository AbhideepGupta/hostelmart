import { useEffect, useState } from "react";
import { getImageUrl } from "../services/api";
import { formatPrice, formatRelativeDate, getInitials } from "../utils/format";
import { EditIcon, ImageIcon, TrashIcon } from "./Icons";
import Button from "./ui/Button";
import { Modal } from "./ui/Modal";

export default function ListingDetailModal({
  post,
  open,
  onClose,
  isOwner = false,
  onEdit,
  onDelete,
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [post?._id]);

  if (!post) return null;

  const imageUrl = getImageUrl(post.image);
  const sellerName = post.postedBy?.name || "Hostel Student";
  const sellerEmail = post.postedBy?.email;

  return (
    <Modal open={open} onClose={onClose} title={post.title} maxWidth="max-w-xl">
      <div className="space-y-5">
        <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
          {imageUrl && !imgError ? (
            <img
              src={imageUrl}
              alt={post.title}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center gap-2 text-slate-400">
              <ImageIcon className="w-10 h-10" />
              <span className="text-xs font-medium text-slate-500">
                No image attached
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Listed Price
            </span>
            <p className="font-display text-2xl font-bold text-slate-900 tabular-nums">
              {formatPrice(post.price)}
            </p>
          </div>
          {post.createdAt && (
            <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Posted {formatRelativeDate(post.createdAt)}
            </span>
          )}
        </div>

        <div className="space-y-1.5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Description
          </h4>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
            {post.description}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
              {getInitials(sellerName)}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">
                {sellerName}
              </p>
              {sellerEmail ? (
                <a
                  href={`mailto:${sellerEmail}?subject=${encodeURIComponent(
                    `HostelMart Inquiry: ${post.title}`,
                  )}`}
                  className="text-xs text-indigo-600 hover:underline truncate block"
                >
                  {sellerEmail}
                </a>
              ) : (
                <p className="text-xs text-slate-500">Campus Resident</p>
              )}
            </div>
          </div>

          {sellerEmail && !isOwner && (
            <a
              href={`mailto:${sellerEmail}?subject=${encodeURIComponent(
                `HostelMart Inquiry: ${post.title}`,
              )}`}
              className="shrink-0 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
            >
              Contact Seller
            </a>
          )}
        </div>

        {isOwner && (onEdit || onDelete) && (
          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose();
                  onEdit(post);
                }}
              >
                <EditIcon className="w-4 h-4" />
                Edit Listing
              </Button>
            )}
            {onDelete && (
              <Button
                variant="dangerOutline"
                size="sm"
                onClick={() => {
                  onClose();
                  onDelete(post);
                }}
              >
                <TrashIcon className="w-4 h-4" />
                Delete Listing
              </Button>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
