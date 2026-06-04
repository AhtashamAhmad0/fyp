// src/component/modal/CreateFileModal.jsx

import { useState } from "react";
import { X, FileText, FileSpreadsheet, Presentation, File } from "lucide-react";

export default function CreateFileModal({
  isOpen,
  onClose,
  onCreate,
}) {
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState("docx");

  if (!isOpen) return null;

  const fileTypes = [
    {
      label: "Word Document",
      value: "docx",
      icon: <FileText className="text-blue-600" size={20} />,
      extension: ".docx",
    },
    {
      label: "Excel Sheet",
      value: "xlsx",
      icon: <FileSpreadsheet className="text-green-600" size={20} />,
      extension: ".xlsx",
    },
    {
      label: "PowerPoint",
      value: "pptx",
      icon: <Presentation className="text-orange-600" size={20} />,
      extension: ".pptx",
    },
    {
      label: "Text File",
      value: "txt",
      icon: <File className="text-gray-600" size={20} />,
      extension: ".txt",
    },
  ];

  const selectedType = fileTypes.find((t) => t.value === fileType);

  const handleCreate = () => {
    if (!fileName.trim()) {
      alert("Please enter file name");
      return;
    }

    const finalName = fileName.endsWith(selectedType.extension)
      ? fileName
      : `${fileName}${selectedType.extension}`;

    onCreate({
      name: finalName,
      type: fileType,
    });

    setFileName("");
    setFileType("docx");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center">
      <div className="bg-white w-[420px] rounded-2xl shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="bg-green-700 text-white px-6 py-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Create New File</h2>

          <button
            onClick={onClose}
            className="hover:bg-green-600 p-1 rounded-full transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          
          {/* File Name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              File Name
            </label>

            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder="Enter file name"
              className="w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          {/* File Type */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Select File Type
            </label>

            <div className="grid grid-cols-2 gap-3">
              {fileTypes.map((type) => (
                <button
                  key={type.value}
                  onClick={() => setFileType(type.value)}
                  className={`border rounded-xl p-4 flex flex-col items-center gap-2 transition ${
                    fileType === type.value
                      ? "border-green-600 bg-green-50"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  {type.icon}

                  <span className="text-sm font-medium text-gray-700">
                    {type.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100"
          >
            Cancel
          </button>

          <button
            onClick={handleCreate}
            className="px-5 py-2 rounded-lg bg-green-700 text-white hover:bg-green-600 font-semibold"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}