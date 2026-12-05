import Button from "./Button";
import { AlertCircleIcon } from "../Icons";

export function ListingSkeletonGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-soft animate-pulse"
        >
          <div className="aspect-[4/3] bg-slate-200" />
          <div className="p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="h-5 bg-slate-200 rounded-md w-2/3" />
              <div className="h-5 bg-slate-200 rounded-md w-16" />
            </div>
            <div className="space-y-2">
              <div className="h-3.5 bg-slate-100 rounded w-full" />
              <div className="h-3.5 bg-slate-100 rounded w-4/5" />
            </div>
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-slate-200" />
                <div className="h-3.5 bg-slate-200 rounded w-24" />
              </div>
              <div className="h-3 bg-slate-100 rounded w-12" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center max-w-lg mx-auto">
      {icon && (
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          {icon}
        </div>
      )}
      <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
      {description && (
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message = "We couldn't reach the server. Please check your connection and try again.",
  onRetry,
}) {
  return (
    <div className="rounded-2xl border border-rose-200 bg-rose-50/60 px-6 py-10 text-center max-w-lg mx-auto">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-100 text-rose-600">
        <AlertCircleIcon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-600">{message}</p>
      {onRetry && (
        <div className="mt-5">
          <Button variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
