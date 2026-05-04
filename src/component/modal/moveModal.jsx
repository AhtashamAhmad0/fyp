import { useState } from "react";
import { X, Folder } from "lucide-react";

export default function MoveModal({
  isOpen,
  onClose,
  item,
  folders,
  onMove
}) {
  const [selectedFolderId, setSelectedFolderId] = useState(null);

  if (!isOpen || !item) return null;

  const handleMoveClick = () => {
    if (!selectedFolderId) {
      alert("Please select a destination folder");
      return;
    }
    onMove(selectedFolderId);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white w-[420px] rounded-xl shadow-lg p-5">

        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">
            Move "{item.name}"
          </h2>
          <button onClick={onClose}>
            <X />
          </button>
        </div>

        {/* Folder List */}
        <div className="max-h-64 overflow-y-auto border rounded-lg">
          {folders.length === 0 ? (
            <div className="p-4 text-gray-500 text-center">
              No folders available
            </div>
          ) : (
            folders.map((folder) => (
              <div
                key={folder.id}
                onClick={() => setSelectedFolderId(folder.folder_id)}
                className={`flex items-center gap-2 px-4 py-2 cursor-pointer 
                  hover:bg-green-100 
                  ${selectedFolderId === folder.folder_id ? "bg-green-200" : ""}
                `}
              >
                <Folder size={18} className="text-green-600" />
                {folder.name}
              </div>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 rounded-lg"
          >
            Cancel
          </button>

          <button
            onClick={handleMoveClick}
            className="px-4 py-2 bg-green-700 text-white rounded-lg"
          >
            Move
          </button>
        </div>
      </div>
    </div>
  );
}