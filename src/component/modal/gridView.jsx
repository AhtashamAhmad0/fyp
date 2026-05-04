import { MoreVertical, Folder, FileText, FileImage, File } from "lucide-react";
import FileActionMenu from "./fileActionMenu";

export default function GridView({
   files,
  onOpen,
  activeMenu,
  setActiveMenu,
  onStar,
  onDownload,
  onShare,
  onRename,
  onDelete,
   onMove, 
  selectedIds,
  toggleSelect,
}) {

  const getIcon = (file) => {
    if (file.type === "folder") return <Folder size={40} className="text-green-600" />;
    if (file.mimeType?.includes("image")) return <FileImage size={40} className="text-green-500" />;
    if (file.mimeType?.includes("pdf")) return <FileText size={40} className="text-red-500" />;
    return <File size={40} className="text-gray-500" />;
  };

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6 p-6">
     {files.map((file) => {
  const isOpen = activeMenu?.id === file.id;

  return (
    <div key={file.id} className="relative bg-white border rounded-xl p-4 hover:shadow-lg transition group">
      
       {/* ✅ Checkbox */}
      <input
        type="checkbox"
        checked={selectedIds.has(file.id)}
        onChange={() => toggleSelect(file.id)}
        onClick={(e) => e.stopPropagation()}
        className="absolute top-2 left-2 w-4 h-4 z-50"
      />
        {/* 3 dots */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setActiveMenu(isOpen ? { id: null } : { id: file.id });
        }}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded-full hover:bg-green-100"
      >
        <MoreVertical size={18} />
      </button>
        

       {isOpen && (
        <div className="absolute top-10 right-2 z-50">
          <FileActionMenu
            file={file}
            hasEditPermission={true}
            hasViewPermission={true}
            onStar={onStar}
            onDownload={onDownload}
            onShare={onShare}
            onRename={onRename}
            onMove={onMove} 
            onDelete={onDelete}
          />
        </div>
      )}

      <div onClick={() => onOpen(file)} className="flex flex-col items-center justify-center cursor-pointer">
        {getIcon(file)}
        <p className="mt-3 text-sm text-center break-words">{file.name}</p>
      </div>
    </div>
  );
})}
    </div>
  );
}