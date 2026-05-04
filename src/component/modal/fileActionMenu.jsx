import { Star, Download, Share2, Edit3, Trash2, FolderInput } from "lucide-react";

export default function FileActionMenu({ file, onStar, onDownload, onShare, onRename, onDelete, onMove, hasEditPermission, hasViewPermission }) {
  return (
    <div className="absolute right-0 mt-2 w-44 bg-white border rounded-lg shadow-lg z-50">

      {/* Star - Always visible */}
      <button
        onClick={() => onStar(file)}
        className="flex items-center gap-2 px-4 py-2 hover:bg-green-50 w-full text-sm"
      >
        <Star size={16} className={file.starred || file.is_starred ? "fill-yellow-400 text-yellow-400" : ""} />
        {file.starred || file.is_starred ? "Unstar" : "Star"}
      </button>

      {/* Download/Save */}
      {hasViewPermission && (
        <button
          onClick={() => onDownload(file)}
          className="flex items-center gap-2 px-4 py-2 hover:bg-green-50 w-full text-sm"
        >
          <Download size={16} />
          Save
        </button>
      )}

      {/* Share, Rename, Delete - Edit only */}
      {hasEditPermission && (
        <>
          <button
            onClick={() => onShare(file)}
            className="flex items-center gap-2 px-4 py-2 hover:bg-green-50 w-full text-sm"
          >
            <Share2 size={16} />
            {file.shared ? "Manage Share" : "Share"}
          </button>

          <button
            onClick={() => onRename(file)}
            className="flex items-center gap-2 px-4 py-2 hover:bg-green-50 w-full text-sm"
          >
            <Edit3 size={16} />
            Rename
          </button>
          <button
            onClick={() => onMove(file)}
            className="flex items-center gap-2 px-4 py-2 hover:bg-green-50 w-full text-sm"
          >
            <FolderInput size={16} className="text-blue-600" />
            Move to
          </button>
          <button
            onClick={() => onDelete(file)}
            className="flex items-center gap-2 px-4 py-2 hover:bg-red-50 text-red-600 w-full text-sm"
          >
            <Trash2 size={16} />
            Delete
          </button>
        </>
      )}
    </div>
  );
}