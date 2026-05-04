import { X, CheckCircle2, Loader2, AlertCircle } from "lucide-react";

/**
 * UploadProgressBar
 *
 * Props:
 *   uploads  {Array<{ id, name, progress, status }>}
 *             status: "uploading" | "done" | "error"
 *   onDismiss {function(id)}
 */
export default function UploadProgressBar({ uploads = [], onDismiss }) {
  if (uploads.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 w-80 space-y-2">
      {uploads.map((u) => (
        <div
          key={u.id}
          className="bg-white border border-gray-200 rounded-xl shadow-lg px-4 py-3 flex flex-col gap-1.5"
        >
          {/* Top row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              {u.status === "uploading" && (
                <Loader2 size={15} className="text-green-700 animate-spin shrink-0" />
              )}
              {u.status === "done" && (
                <CheckCircle2 size={15} className="text-green-600 shrink-0" />
              )}
              {u.status === "error" && (
                <AlertCircle size={15} className="text-red-500 shrink-0" />
              )}
              <span className="text-sm font-medium text-gray-800 truncate">{u.name}</span>
            </div>
            {(u.status === "done" || u.status === "error") && (
              <button
                onClick={() => onDismiss(u.id)}
                className="text-gray-400 hover:text-gray-600 shrink-0"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Progress bar */}
          {u.status === "uploading" && (
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-green-600 rounded-full transition-all duration-300"
                style={{ width: `${u.progress ?? 0}%` }}
              />
            </div>
          )}
          {u.status === "error" && (
            <p className="text-xs text-red-500">{u.errorMsg || "Upload failed"}</p>
          )}
        </div>
      ))}
    </div>
  );
}