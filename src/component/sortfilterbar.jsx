import { ArrowUpDown, Filter } from "lucide-react";

/**
 * SortFilterBar
 *
 * Props:
 *   sortBy       {string}    "name" | "date" | "type"
 *   sortDir      {string}    "asc" | "desc"
 *   filterType   {string}    "all" | "file" | "folder" | "image" | "pdf"
 *   onSortChange {function({ sortBy, sortDir })}
 *   onFilterChange {function(filterType)}
 */
export default function SortFilterBar({
  sortBy, sortDir, filterType, onSortChange, onFilterChange,
}) {
  const sorts = [
    { value: "name", label: "Name" },
    { value: "date", label: "Date" },
    { value: "type", label: "Type" },
  ];

  const filters = [
    { value: "all",    label: "All" },
    { value: "folder", label: "Folders" },
    { value: "file",   label: "Files" },
    { value: "image",  label: "Images" },
    { value: "pdf",    label: "PDFs" },
  ];

  const toggleDir = (field) => {
    if (sortBy === field) {
      onSortChange({ sortBy: field, sortDir: sortDir === "asc" ? "desc" : "asc" });
    } else {
      onSortChange({ sortBy: field, sortDir: "asc" });
    }
  };

  return (
    <div className="flex items-center gap-3 flex-wrap">
      {/* Sort */}
      <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-3 py-1.5">
        <ArrowUpDown size={14} className="text-gray-400" />
        {sorts.map((s) => (
          <button
            key={s.value}
            onClick={() => toggleDir(s.value)}
            className={`text-xs px-2 py-0.5 rounded font-medium transition-colors ${
              sortBy === s.value
                ? "bg-green-100 text-green-800"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {s.label}
            {sortBy === s.value && (
              <span className="ml-0.5">{sortDir === "asc" ? "↑" : "↓"}</span>
            )}
          </button>
        ))}
      </div>

      {/* Filter */}
      <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-lg px-3 py-1.5">
        <Filter size={14} className="text-gray-400" />
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => onFilterChange(f.value)}
            className={`text-xs px-2 py-0.5 rounded font-medium transition-colors ${
              filterType === f.value
                ? "bg-green-100 text-green-800"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}