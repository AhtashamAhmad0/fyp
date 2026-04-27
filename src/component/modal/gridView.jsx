import { Folder, FileText, FileImage, File } from "lucide-react";

export default function GridView({ files, onOpen }) {

  const getFileIcon = (file) => {
    if (file.type === "folder") return <Folder className="text-green-600" size={40} />;
    if (file.mimeType?.includes("image")) return <FileImage className="text-green-500" size={40} />;
    if (file.mimeType?.includes("pdf")) return <FileText className="text-red-500" size={40} />;
    return <File className="text-gray-500" size={40} />;
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4">
      {files.map((file) => (
        <div
          key={file.id}
          onClick={() => onOpen(file)}
          className="bg-white rounded-xl shadow hover:shadow-lg transition cursor-pointer p-4 flex flex-col items-center text-center"
        >
          <div className="mb-3">{getFileIcon(file)}</div>

          <p className="text-sm font-medium text-gray-800 break-all line-clamp-2">
            {file.name}
          </p>

          <p className="text-xs text-gray-400 mt-2">
            {file.createdAt
              ? new Date(file.createdAt).toLocaleDateString()
              : ""}
          </p>
        </div>
      ))}
    </div>
  );
}