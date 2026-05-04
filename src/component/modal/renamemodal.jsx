import { useState, useEffect } from "react";
import { X, Edit3 } from "lucide-react";

/**
 * RenameModal — replaces the native browser prompt() for renaming files/folders.
 *
 * Props:
 *   isOpen   {boolean}
 *   item     {object}   — the file/folder being renamed  { name, type }
 *   onClose  {function}
 *   onRename {function(newName: string)}
 */
export default function RenameModal({ isOpen, item, onClose, onRename }) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen && item) {
      setName(item.name || "");
      setError("");
    }
  }, [isOpen, item]);

  if (!isOpen || !item) return null;

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) { setError("Name cannot be empty."); return; }
    if (trimmed === item.name) { onClose(); return; }
    onRename(trimmed);
    onClose();
  };

  const handleKey = (e) => {
    if (e.key === "Enter") handleSubmit();
    if (e.key === "Escape") onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2 text-gray-800">
            <Edit3 size={18} className="text-green-700" />
            <h2 className="text-lg font-bold">
              Rename {item.type === "folder" ? "Folder" : "File"}
            </h2>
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
          <label className="block text-sm font-medium text-gray-600 mb-1.5">
            New name
          </label>
          <input
            autoFocus
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(""); }}
            onKeyDown={handleKey}
            className={`w-full px-4 py-2.5 rounded-lg border ${
              error ? "border-red-400 focus:ring-red-300" : "border-gray-300 focus:ring-green-300"
            } focus:outline-none focus:ring-2 text-gray-800`}
            placeholder="Enter new name…"
          />
          {error && <p className="mt-1.5 text-xs text-red-500">{error}</p>}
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
            onClick={handleSubmit}
            className="px-5 py-2 rounded-lg bg-green-800 hover:bg-green-700 text-white font-medium text-sm transition-colors"
          >
            Rename
          </button>
        </div>
      </div>
    </div>
  );
}