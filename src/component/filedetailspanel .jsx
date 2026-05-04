import { X, Folder, FileText, FileImage, File, User, Calendar, HardDrive, Tag } from "lucide-react";
import { formatSize, formatDate, formatTime } from "../utils/filehelpers";

/**
 * FileDetailsPanel — slide-in right panel showing file/folder metadata.
 *
 * Props:
 *   file     {object|null}
 *   onClose  {function}
 */
export default function FileDetailsPanel({ file, onClose }) {
  if (!file) return null;

  const getIcon = () => {
    if (file.type === "folder") return <Folder size={40} className="text-green-600" />;
    if (file.mimeType?.includes("image")) return <FileImage size={40} className="text-green-500" />;
    if (file.mimeType?.includes("pdf")) return <FileText size={40} className="text-red-500" />;
    return <File size={40} className="text-gray-500" />;
  };

  const rows = [
    {
      icon: <Tag size={15} className="text-gray-400" />,
      label: "Type",
      value: file.type === "folder" ? "Folder" : file.mimeType || "Unknown",
    },
    {
      icon: <Calendar size={15} className="text-gray-400" />,
      label: "Created",
      value: file.createdAt
        ? `${formatDate(file.createdAt)} at ${formatTime(file.createdAt)}`
        : "—",
    },
    {
      icon: <User size={15} className="text-gray-400" />,
      label: "Owner",
      value: file.isOwner ? "You" : file.sharedBy || "—",
    },
    {
      icon: <HardDrive size={15} className="text-gray-400" />,
      label: "Size",
      value: file.size ? formatSize(file.size) : "—",
    },
    {
      icon: <Tag size={15} className="text-gray-400" />,
      label: "Permission",
      value: file.permission === "edit" ? "Can Edit" : "Can View",
    },
  ];

  return (
    <>
      {/* Overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/10"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-80 bg-white shadow-2xl z-50 flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-800">Details</h3>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-gray-100 rounded-full text-gray-400"
          >
            <X size={16} />
          </button>
        </div>

        {/* Icon + Name */}
        <div className="flex flex-col items-center gap-3 px-5 py-6 border-b border-gray-100 bg-gray-50">
          {getIcon()}
          <p className="text-center font-semibold text-gray-800 break-all text-sm leading-snug">
            {file.name}
          </p>
          {file.starred && (
            <span className="text-xs bg-yellow-50 text-yellow-600 px-2 py-0.5 rounded-full font-medium">
              ⭐ Starred
            </span>
          )}
          {file.shared && !file.isOwner && (
            <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium">
              Shared with you
            </span>
          )}
        </div>

        {/* Metadata rows */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">{row.icon}</div>
              <div className="min-w-0">
                <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">
                  {row.label}
                </p>
                <p className="text-sm text-gray-700 break-all mt-0.5">{row.value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes slide-in-right {
          from { transform: translateX(100%); }
          to   { transform: translateX(0); }
        }
        .animate-slide-in-right {
          animation: slide-in-right 0.22s ease-out;
        }
      `}</style>
    </>
  );
}