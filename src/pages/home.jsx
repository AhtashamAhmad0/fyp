import { useRef, useState, useEffect } from "react";

import NewFolderModal from "../component/modal/newfoldermodal";

import ShareModal from "../component/modal/shareModal";

import {
  Folder,
  FileText,
  Star,
  Share2,
  Download,
  Trash2,
  FileImage,
  File,
  X,
  ArrowLeft,
  MoreVertical,
  Edit3,
} from "lucide-react";
import DataService from "../service/axios";

function Home() {
  const [files, setFiles] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [activeFile, setActiveFile] = useState(null);
  const [activeMenu, setActiveMenu] = useState(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [starredFileIds, setStarredFileIds] = useState([]);

  // User ID - You can get this from localStorage, props, or context
  const currentUserId = localStorage.getItem('userId') || '1';

  const fileInputRef = useRef();
  const folderInputRef = useRef();

  // ================= Load Files on Component Mount =================
  useEffect(() => {
    fetchFiles();
    fetchStarredFiles();
    checkForSharedItem();
  }, []);

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const response = await DataService.get('file/files');
      
      if (response.data.success) {
        // Filter files by current user and transform API data to component format
        const userFiles = response.data.files
          .filter(f => f.uploader_id.toString() === currentUserId)
          .map(apiFile => ({
            id: apiFile.file_id,
            name: apiFile.name,
            type: "file",
            mimeType: getFileMimeType(apiFile.name),
            parentId: apiFile.folder_id,
            starred: false, // Will be updated from starred API
            shared: false,
            createdAt: new Date(apiFile.uploaded_at || Date.now()),
            apiPath: apiFile.path,
            file_id: apiFile.file_id,
            permission: "edit", // Owner has full permissions
            isOwner: true,
          }));
        
        setFiles(userFiles);
      }
    } catch (error) {
      console.error('Error fetching files:', error);
      alert('Failed to load files');
    } finally {
      setLoading(false);
    }
  };

  const fetchStarredFiles = async () => {
    try {
      const response = await DataService.get(`star/files/${currentUserId}`);
      if (response.data.success) {
        const starredIds = response.data.files.map(f => f.file_id);
        setStarredFileIds(starredIds);
        
        // Update files state to reflect starred status
        setFiles(prev => prev.map(file => ({
          ...file,
          starred: starredIds.includes(file.file_id)
        })));
      }
    } catch (error) {
      console.error('Error fetching starred files:', error);
    }
  };

  const checkForSharedItem = () => {
    const sharedItem = localStorage.getItem('selectedSharedItem');
    if (sharedItem) {
      try {
        const item = JSON.parse(sharedItem);
        
        // Add shared item to files list if not already present
        const existingFile = files.find(f => f.file_id === item.file_id);
        if (!existingFile) {
          const sharedFile = {
            id: item.id,
            file_id: item.file_id,
            name: item.name,
            type: item.type,
            mimeType: getFileMimeType(item.name),
            parentId: null,
            starred: false,
            shared: true,
            createdAt: new Date(),
            permission: item.permission,
            isOwner: false,
            sharedBy: item.sharedBy,
            shareId: item.shareId,
          };
          
          setFiles(prev => [...prev, sharedFile]);
        }
        
        // Clear from localStorage
        localStorage.removeItem('selectedSharedItem');
      } catch (error) {
        console.error('Error parsing shared item:', error);
      }
    }
  };

  // Helper function to determine MIME type from file name
  const getFileMimeType = (fileName) => {
    const extension = fileName.split('.').pop()?.toLowerCase();
    const mimeTypes = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'pdf': 'application/pdf',
      'doc': 'application/msword',
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'txt': 'text/plain'
    };
    return mimeTypes[extension] || 'application/octet-stream';
  };

  // ================= Upload =================
  const handleUploadClick = () => fileInputRef.current.click();
  
  const handleFolderUploadClick = () => folderInputRef.current.click();

  const handleFileUpload = async (e) => {
    const selectedFiles = Array.from(e.target.files);
    setLoading(true);

    for (const file of selectedFiles) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('uploader_id', currentUserId);
        
        // If inside a folder, add folder_id
        if (currentFolderId) {
          formData.append('folder_id', currentFolderId.toString());
        }

        const response = await DataService.post('file/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        if (response.data.success) {
          // Add uploaded file to local state
          const newFile = {
            id: response.data.file_id,
            name: file.name,
            type: "file",
            mimeType: file.type,
            parentId: currentFolderId,
            starred: false,
            shared: false,
            createdAt: new Date(),
            apiPath: response.data.path,
            file_id: response.data.file_id,
            file: file, // Keep original file for preview
            permission: "edit",
            isOwner: true,
          };

          setFiles((prev) => [...prev, newFile]);
        }
      } catch (error) {
        console.error('Error uploading file:', error);
        alert(`Failed to upload ${file.name}`);
      }
    }

    setLoading(false);
    e.target.value = "";
  };

  const handleFolderUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files);
    const folderStructure = {};
    const newFiles = [];
    setLoading(true);

    // Build folder structure from uploaded files
    uploadedFiles.forEach((file) => {
      const pathParts = file.webkitRelativePath.split('/');
      let currentParentId = currentFolderId; // Start from current folder if inside one
      
      // Create folders for each level in the path (except the last part which is the file)
      for (let i = 0; i < pathParts.length - 1; i++) {
        const folderName = pathParts.slice(0, i + 1).join('/');
        
        if (!folderStructure[folderName]) {
          const folderId = `folder_${Date.now()}_${Math.random()}`;
          folderStructure[folderName] = {
            id: folderId,
            name: pathParts[i],
            type: "folder",
            parentId: currentParentId,
            starred: false,
            shared: false,
            createdAt: new Date(),
            permission: "edit",
            isOwner: true,
          };
          currentParentId = folderId; // Next folder's parent is this folder
        } else {
          currentParentId = folderStructure[folderName].id;
        }
      }
    });

    // Add all folders to state first
    const folders = Object.values(folderStructure);
    folders.forEach(folder => {
      newFiles.push(folder);
    });

    // Now add files with their proper parent folder IDs
    uploadedFiles.forEach((file) => {
      const pathParts = file.webkitRelativePath.split('/');
      
      // Find the parent folder ID for this file
      let parentFolderId = currentFolderId;
      if (pathParts.length > 1) {
        const parentFolderPath = pathParts.slice(0, -1).join('/');
        if (folderStructure[parentFolderPath]) {
          parentFolderId = folderStructure[parentFolderPath].id;
        }
      }

      const newFile = {
        id: `file_${Date.now()}_${Math.random()}`,
        name: pathParts[pathParts.length - 1], // Get the actual file name
        type: "file",
        mimeType: file.type || getFileMimeType(file.name),
        parentId: parentFolderId,
        starred: false,
        shared: false,
        createdAt: new Date(),
        file: file, // Keep original file for preview and download
        permission: "edit",
        isOwner: true,
      };

      newFiles.push(newFile);
    });

    // Add all folders and files to state at once
    setFiles((prev) => [...prev, ...newFiles]);

    setLoading(false);
    e.target.value = "";
  };

  // ================= Folder Create =================
  const handleCreateFolder = (folderName) => {
    setFiles((prev) => [
      ...prev,
      {
        id: Date.now(),
        name: folderName,
        type: "folder",
        parentId: currentFolderId,
        starred: false,
        shared: false,
        createdAt: new Date(),
        permission: "edit",
        isOwner: true,
      },
    ]);
  };

  // ================= Navigation =================
  const openFolder = (id) => setCurrentFolderId(id);

  const goBack = () => {
    const parent = files.find((f) => f.id === currentFolderId);
    setCurrentFolderId(parent?.parentId ?? null);
  };

  // ================= Actions =================
  const toggleStar = async (file) => {
    if (!file.file_id) {
      alert("Cannot star folders or local files yet");
      return;
    }

    try {
      const isStarred = starredFileIds.includes(file.file_id);
      
      if (isStarred) {
        // Unstar
        await DataService.delete('star/file', {
          data: {
            user_id: parseInt(currentUserId),
            file_id: file.file_id
          }
        });
        
        setStarredFileIds(prev => prev.filter(id => id !== file.file_id));
      } else {
        // Star
        await DataService.post('star/file', {
          user_id: parseInt(currentUserId),
          file_id: file.file_id
        });
        
        setStarredFileIds(prev => [...prev, file.file_id]);
      }

      // Update files state
      setFiles((prev) =>
        prev.map((f) =>
          f.file_id === file.file_id ? { ...f, starred: !isStarred } : f
        )
      );
    } catch (error) {
      console.error('Error toggling star:', error);
      
      // Check if it's a conflict error (already starred)
      if (error.response?.status === 409) {
        alert('This file is already starred');
      } else {
        alert('Failed to update star status');
      }
    }
    
    setActiveMenu(null);
  };

  const toggleShare = (file) => {
    setSelectedFile(file);
    setShareModalOpen(true);
    setActiveMenu(null);
  };

  const handleRename = async (file) => {
    const newName = prompt("Enter new name:", file.name);
    if (newName && newName !== file.name) {
      try {
        // TODO: Add API call to rename file
        // await DataService.put(`file/${file.file_id}`, { name: newName });
        
        setFiles((prev) =>
          prev.map((f) =>
            f.id === file.id ? { ...f, name: newName } : f
          )
        );
      } catch (error) {
        console.error('Error renaming file:', error);
        alert('Failed to rename file');
      }
    }
    setActiveMenu(null);
  };

  const handleDelete = async (file) => {
    if (window.confirm(`Delete "${file.name}"?`)) {
      try {
        // TODO: Add API call to delete file
        // await DataService.delete(`file/${file.file_id}`);
        
        setFiles((prev) => prev.filter((f) => f.id !== file.id));
      } catch (error) {
        console.error('Error deleting file:', error);
        alert('Failed to delete file');
      }
    }
    setActiveMenu(null);
  };

  const handleDownload = async (file) => {
    if (file.type === "folder") return;
    
    try {
      // If file object exists (recently uploaded), use blob
      if (file.file) {
        const url = URL.createObjectURL(file.file);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
      } else if (file.apiPath) {
        // Download from server using apiPath
        const response = await DataService.get(`file/download/${file.file_id}`, {
          responseType: 'blob'
        });
        
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        alert("File path not available");
      }
    } catch (error) {
      console.error('Error downloading file:', error);
      alert('Failed to download file');
    }
    
    setActiveMenu(null);
  };

  // ================= Filtering =================
  const searchedItems = files.filter((f) =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const recentFiles = searchedItems.filter(
    (f) => f.parentId === null
  );

  const starredFiles = searchedItems.filter((f) => f.starred);
  const sharedFiles = searchedItems.filter((f) => f.shared);

  // Files inside the currently open folder
  const folderFiles = files.filter((f) => f.parentId === currentFolderId);

  // ================= File Icon =================
  const getFileIcon = (file) => {
    if (file.type === "folder")
      return <Folder className="text-green-600" size={22} />;
    if (file.mimeType?.includes("image"))
      return <FileImage className="text-green-500" size={22} />;
    if (file.mimeType?.includes("pdf"))
      return <FileText className="text-red-500" size={22} />;
    return <File className="text-gray-500" size={22} />;
  };

  // ================= File Row =================
  const FileRow = ({ file }) => {
    const isOpen = activeMenu === file.id;
    const hasEditPermission = file.permission === "edit" || file.isOwner;
    const hasViewPermission = file.permission === "view" || hasEditPermission;

    return (
      <div className="flex items-center justify-between px-6 py-4 border-b hover:bg-green-50 relative">
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={() =>
            file.type === "folder"
              ? openFolder(file.id)
              : setActiveFile(file)
          }
        >
          {getFileIcon(file)}
          <div>
            <span className="font-medium text-gray-800 hover:text-green-700">
              {file.name}
            </span>
            {file.shared && !file.isOwner && (
              <p className="text-xs text-gray-500">
                Shared by {file.sharedBy} • {file.permission === "edit" ? "Can Edit" : "Can View"}
              </p>
            )}
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() =>
              setActiveMenu(isOpen ? null : file.id)
            }
            className="p-2 hover:bg-green-100 rounded-full"
          >
            <MoreVertical size={18} />
          </button>

          {isOpen && (
            <div className="absolute right-0 mt-2 w-44 bg-white border rounded-lg shadow-lg z-50">
              {/* Star - Always visible */}
              <button
                onClick={() => toggleStar(file)}
                className="flex items-center gap-2 px-4 py-2 hover:bg-green-50 w-full text-sm"
              >
                <Star 
                  size={16} 
                  className={file.starred ? "fill-yellow-400 text-yellow-400" : ""} 
                />
                {file.starred ? "Unstar" : "Star"}
              </button>

              {/* Download/Save - Visible for view and edit permissions */}
              {hasViewPermission && (
                <button
                  onClick={() => handleDownload(file)}
                  className="flex items-center gap-2 px-4 py-2 hover:bg-green-50 w-full text-sm"
                >
                  <Download size={16} />
                  Save
                </button>
              )}

              {/* Share, Rename, Delete - Only for edit permission or owner */}
              {hasEditPermission && (
                <>
                  <button
                    onClick={() => toggleShare(file)}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-green-50 w-full text-sm"
                  >
                    <Share2 size={16} />
                    {file.shared ? "Manage Share" : "Share"}
                  </button>

                  <button
                    onClick={() => handleRename(file)}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-green-50 w-full text-sm"
                  >
                    <Edit3 size={16} />
                    Rename
                  </button>

                  <button
                    onClick={() => handleDelete(file)}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-red-50 text-red-600 w-full text-sm"
                  >
                    <Trash2 size={16} />
                    Delete
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-green-50 overflow-auto">
      {/* HEADER */}
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <input
          type="text"
          placeholder="Search files..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-green-100 px-4 py-2 rounded-lg w-1/3 focus:ring-2 focus:ring-green-500 outline-none"
        />

        <div className="flex gap-3">
          <button
            onClick={handleUploadClick}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            {loading ? "Uploading..." : "Upload File"}
          </button>

          <button
            onClick={handleFolderUploadClick}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            {loading ? "Uploading..." : "Upload Folder"}
          </button>

          <button
            onClick={() => setModalOpen(true)}
            className="border border-green-600 text-green-700 px-4 py-2 rounded-lg hover:bg-green-50"
          >
            New Folder
          </button>
        </div>
      </header>

      <input
        type="file"
        multiple
        ref={fileInputRef}
        onChange={handleFileUpload}
        className="hidden"
      />

      <input
        type="file"
        ref={folderInputRef}
        onChange={handleFolderUpload}
        className="hidden"
        webkitdirectory=""
        directory=""
        multiple
      />

      {/* BACK BUTTON */}
      {currentFolderId !== null && (
        <div className="max-w-6xl mx-auto mt-4">
          <button
            onClick={goBack}
            className="flex items-center gap-2 text-green-700 font-semibold"
          >
            <ArrowLeft size={18} /> Back
          </button>
        </div>
      )}

      {/* ===== FOLDER OPEN: Share Button + Folder Contents ===== */}
      {currentFolderId !== null && (
        <div className="max-w-6xl mx-auto mt-6">
          {/* Share Folder button */}
          <div className="flex justify-end mb-4">
            <button
              onClick={() => {
                const currentFolder = files.find(
                  (f) => f.id === currentFolderId
                );
                if (currentFolder && (currentFolder.isOwner || currentFolder.permission === "edit")) {
                  setSelectedFile(currentFolder);
                  setShareModalOpen(true);
                } else {
                  alert("You don't have permission to share this folder");
                }
              }}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
            >
              <Share2 size={18} />
              Share Folder
            </button>
          </div>

          {/* Files inside current folder */}
          <section className="bg-white rounded-xl shadow">
            {folderFiles.length > 0 ? (
              folderFiles.map((file) => <FileRow key={file.id} file={file} />)
            ) : (
              <div className="p-6 text-gray-500 text-center">
                No files or folders in this folder yet.
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===== WHEN NO FOLDER OPEN: RECENT, STARRED, SHARED ===== */}
      {currentFolderId === null && (
        <>
          {/* RECENT */}
          <section className="max-w-6xl mx-auto mt-6 bg-white rounded-xl shadow">
            <h2 className="px-6 py-4 font-bold bg-green-100 border-b">
              Recent
            </h2>
            {recentFiles.length > 0 ? (
              recentFiles.map((file) => (
                <FileRow key={file.id} file={file} />
              ))
            ) : (
              <div className="p-6 text-gray-500 text-center">
                {loading ? "Loading files..." : "No recent files found."}
              </div>
            )}
          </section>

          {/* STARRED */}
          <section className="max-w-6xl mx-auto mt-8 bg-white rounded-xl shadow">
            <h2 className="px-6 py-4 font-bold bg-green-100 border-b">
              Starred
            </h2>
            {starredFiles.length > 0 ? (
              starredFiles.map((file) => (
                <FileRow key={file.id} file={file} />
              ))
            ) : (
              <div className="p-6 text-gray-500 text-center">
                No starred files yet.
              </div>
            )}
          </section>

          {/* SHARED */}
          <section className="max-w-6xl mx-auto mt-8 mb-20 bg-white rounded-xl shadow">
            <h2 className="px-6 py-4 font-bold bg-green-100 border-b">
              Shared
            </h2>
            {sharedFiles.length > 0 ? (
              sharedFiles.map((file) => (
                <FileRow key={file.id} file={file} />
              ))
            ) : (
              <div className="p-6 text-gray-500 text-center">
                No shared files yet.
              </div>
            )}
          </section>
        </>
      )}

      {/* PREVIEW */}
      {activeFile && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white w-4/5 h-4/5 rounded-xl flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <span className="font-semibold">{activeFile.name}</span>
              <button onClick={() => setActiveFile(null)}>
                <X />
              </button>
            </div>

            <div className="flex-1 bg-gray-100 overflow-auto p-4">
              {activeFile.file && activeFile.mimeType?.includes("image") ? (
                <img
                  src={URL.createObjectURL(activeFile.file)}
                  className="max-w-full h-auto mx-auto"
                  alt=""
                />
              ) : activeFile.file ? (
                <iframe
                  src={URL.createObjectURL(activeFile.file)}
                  className="w-full h-full"
                  title="preview"
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">Preview not available for server files</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ShareModal
        isOpen={shareModalOpen}
        file={selectedFile}
        onClose={() => setShareModalOpen(false)}
        onSend={({ fileId, email, permission }) => {
          console.log("Shared:", fileId, email, permission);

          // TODO: Add API call to share file
          // await DataService.post('share/file', { file_id: fileId, email, permission });

          setFiles((prev) =>
            prev.map((f) =>
              f.id === fileId
                ? { ...f, shared: true }
                : f
            )
          );
        }}
      />

      <NewFolderModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreateFolder}
      />
    </div>
  );
}

export default Home;