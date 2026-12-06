import { useState } from "react";
import { getImageUrl } from "../services/api";
import { formatPrice, formatRelativeDate, getInitials } from "../utils/format";
import { EditIcon, ImageIcon, TrashIcon } from "./Icons";
import Button from "./ui/Button";

export default function ListingCard({
  post,
  isOwner = false,
  onEdit,
  onDelete,
  onSelect,
  sellerFallbackName,
}) {
  const [imgError, setImgError] = useState(false);
  const imageUrl = getImageUrl(post.image);
  const sellerName = post.postedBy?.name || sellerFallbackName || "Hostel Student";
  const postedDate = formatRelativeDate(post.createdAt);

  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg hover:border-slate-300">
      {/* Image Container */}
      <button
        type="button"
        onClick={() => onSelect?.(post)}
        className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden text-left focus-visible:outline-none"
      >
        {imageUrl && !imgError ? (
          <img
            src={imageUrl}
            alt={post.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200/70 text-slate-400">
            <ImageIcon className="w-8 h-8" />
            <span className="text-xs font-medium text-slate-500">
              No image provided
            </span>
          </div>
        )}

        {/* Optional Sell / Lend badge only when backend provides isLend */}
        {typeof post.isLend === "boolean" && (
          <span
            className={`absolute top-3 left-3 inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm ${
              post.isLend
                ? "bg-teal-600 text-white"
                : "bg-slate-900/85 text-white"
            }`}
          >
            {post.isLend ? "For Lend" : "For Sale"}
          </span>
        )}

        {isOwner && (
          <span className="absolute top-3 right-3 inline-flex items-center rounded-full bg-white/95 backdrop-blur-sm px-2.5 py-1 text-[11px] font-semibold text-indigo-700 border border-indigo-100 shadow-sm">
            Your listing
          </span>
        )}
      </button>

      {/* Content */}
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelect?.(post)}
              className="text-left focus-visible:outline-none"
            >
              <h3 className="font-display text-base font-semibold text-slate-900 line-clamp-1 group-hover:text-indigo-600 transition-colors">
                {post.title}
              </h3>
            </button>
            <span className="shrink-0 font-display text-base font-bold text-slate-900 tabular-nums">
              {formatPrice(post.price)}
            </span>
          </div>

          <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
            {post.description}
          </p>
        </div>

        <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[11px] font-semibold text-indigo-700 border border-indigo-100">
              {getInitials(sellerName)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-700 truncate">
                {sellerName}
              </p>
              {postedDate && (
                <p className="text-[11px] text-slate-400">{postedDate}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onSelect && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onSelect(post)}
              >
                Details
              </Button>
            )}
            {isOwner && onEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(post)}
                aria-label={`Edit ${post.title}`}
              >
                <EditIcon className="w-3.5 h-3.5" />
                Edit
              </Button>
            )}
            {isOwner && onDelete && (
              <Button
                variant="dangerOutline"
                size="sm"
                onClick={() => onDelete(post)}
                aria-label={`Delete ${post.title}`}
              >
                <TrashIcon className="w-3.5 h-3.5" />
                Delete
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
