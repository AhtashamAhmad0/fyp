import { Folder as FolderIcon, MoreVertical, FileText, FileImage, File } from "lucide-react";

export default function Folder() {
  // Dummy data for folders and files
  const items = [
    { id: 1, name: "Project Documents", type: "folder", createdAt: new Date() },
    { id: 2, name: "Images", type: "folder", createdAt: new Date() },
    { id: 3, name: "Documents", type: "folder", createdAt: new Date() },
    
  ];

  // Helper to get icons
  const getIcon = (item) => {
    if (item.type === "folder") return <FolderIcon className="text-green-600" size={22} />;
    if (item.mimeType?.includes("image")) return <FileImage className="text-green-500" size={22} />;
    if (item.mimeType?.includes("pdf")) return <FileText className="text-red-500" size={22} />;
    return <File className="text-gray-500" size={22} />;
  };

  return (
    <div className="p-6 min-h-screen bg-green-50">
      <h1 className="text-2xl font-bold mb-4 text-gray-800">Files & Folders</h1>
      <p className="text-gray-700 mb-6">
        This is your files section. You can add, view, or manage all your uploaded files and folders here.
      </p>

      {/* List Container */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        {items.map((item) => {
          // Time formatting logic
          const dateStr = item.createdAt.toLocaleDateString();
          const timeStr = item.createdAt.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          });

          return (
            <div 
              key={item.id} 
              className="flex items-center justify-between px-6 py-4 border-b hover:bg-green-50 transition-colors"
            >
              {/* Name and Icon */}
              <div className="flex items-center gap-3 flex-1">
                {getIcon(item)}
                <span className="font-medium text-gray-800 cursor-pointer hover:text-green-700">
                  {item.name}
                </span>
              </div>

              {/* MODIFIED SECTION (Upload Time) */}
              <div className="hidden md:flex flex-col text-right mr-8 w-32">
                <span className="text-sm text-gray-600">{dateStr}</span>
                <span className="text-xs text-gray-400">{timeStr}</span>
              </div>

              {/* Action Button */}
              <button className="p-2 hover:bg-green-100 rounded-full text-gray-500">
                <MoreVertical size={18} />
              </button>
            </div>
          );
        })}

        {items.length === 0 && (
          <div className="p-10 text-center text-gray-500">
            No items found.
          </div>
        )}
      </div>
    </div>
  );
}