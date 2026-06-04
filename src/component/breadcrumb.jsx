import { ChevronRight, Home } from "lucide-react";

/**
 * Breadcrumb — shows folder navigation path.
 *
 * Props:
 *   history       {Array<number|null>}  — folderHistory stack
 *   files         {Array}               — all files/folders to lookup names
 *   currentId     {number|null}
 *   onNavigate    {function(id)}        — called with folder id (or null for root)
 *   folderNames   {Object}              — optional map of { [folderId]: name }
 *                                         for folders not in the files array
 */
export default function Breadcrumb({ history, files, currentId, onNavigate, folderNames = {} }) {
  if (currentId === null) return null;

  // Build path array from history + current, skip nulls (root entries)
  const allIds = [...history.filter((id) => id !== null), currentId];

  const resolveName = (id) => {
    // 1. Try the files/folders array first (works for root-level folders)
    const fromFiles = files.find(
      (f) => f.folder_id === id || f.folder_id === Number(id)
    );
    if (fromFiles?.name) return fromFiles.name;

    // 2. Try the folderNames map (populated from subfolder API responses)
    if (folderNames[id]) return folderNames[id];
    if (folderNames[Number(id)]) return folderNames[Number(id)];

    // 3. Fallback — should rarely happen now
    return `Folder ${id}`;
  };

  const crumbs = allIds.map((id) => ({
    id,
    name: resolveName(id),
  }));

  return (
    <nav className="flex items-center gap-1 text-sm text-gray-500 flex-wrap">
      {/* Root / Home */}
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
