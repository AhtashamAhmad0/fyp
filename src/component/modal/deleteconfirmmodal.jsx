import { Trash2, X, AlertTriangle } from "lucide-react";

/**
 * DeleteConfirmModal — replaces native window.confirm() for deleting files/folders.
 *
 * Props:
 *   isOpen    {boolean}
 *   item      {object}   — { name, type }
 *   onClose   {function}
 *   onConfirm {function}
 */
export default function DeleteConfirmModal({ isOpen, item, onClose, onConfirm }) {
  if (!isOpen || !item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2 text-red-600">
            <AlertTriangle size={18} />
            <h2 className="text-lg font-bold">Confirm Delete</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5">
          <p className="text-gray-700 text-sm leading-relaxed">
            Are you sure you want to delete{" "}
            <span className="font-bold text-gray-900">"{item.name}"</span>?
            {item.type === "folder" && (
              <span className="block mt-1 text-red-500 text-xs">
                ⚠ This will also delete all files inside this folder.
              </span>
            )}
          </p>
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium text-sm transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => { onConfirm(); onClose(); }}
            className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-medium text-sm transition-colors flex items-center gap-2"
          >
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </div>
    </div>
  );
}