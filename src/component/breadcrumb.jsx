import { ChevronRight, Home } from "lucide-react";

/**
 * Breadcrumb — shows folder navigation path.
 *
 * Props:
 *   history     {Array<number|null>}  — folderHistory stack
 *   files       {Array}               — all files/folders to lookup names
 *   currentId   {number|null}
 *   onNavigate  {function(id)}        — called with folder id (or null for root)
 */
export default function Breadcrumb({ history, files, currentId, onNavigate }) {
  if (currentId === null) return null;

  // Build path array from history + current
  const allIds = [...history.filter((id) => id !== null), currentId];

  const crumbs = allIds.map((id) => {
    const folder = files.find((f) => f.folder_id === id);
    return { id, name: folder?.name || `Folder ${id}` };
  });

  return (
    <nav className="flex items-center gap-1 text-sm text-gray-500 flex-wrap">
      {/* Root */}
      <button
        onClick={() => onNavigate(null)}
        className="flex items-center gap-1 hover:text-green-700 transition-colors font-medium"
      >
        <Home size={14} />
        <span>Home</span>
      </button>

      {crumbs.map((crumb, idx) => {
        const isLast = idx === crumbs.length - 1;
        return (
          <span key={crumb.id} className="flex items-center gap-1">
            <ChevronRight size={14} className="text-gray-300" />
            {isLast ? (
              <span className="text-green-800 font-semibold">{crumb.name}</span>
            ) : (
              <button
                onClick={() => onNavigate(crumb.id)}
                className="hover:text-green-700 transition-colors"
              >
                {crumb.name}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}