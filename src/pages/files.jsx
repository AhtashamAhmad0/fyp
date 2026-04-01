import { useEffect, useState, useRef } from "react";
import {
  Folder as FolderIcon, MoreVertical, Star, Edit3,
  Trash2, Download, Loader2, Share2, ArrowLeft, File,
  FileText, FileImage
} from "lucide-react";
import DataService from "../service/axios";
import ShareModal from "../component/modal/shareModal";
import FileActionMenu from "../component/modal/fileActionMenu";
import NewFolderModal from "../component/modal/newfoldermodal";

export default function Folder() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [folderFiles, setFolderFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const fileInputRef = useRef(); // add near other state declarations

  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  useEffect(() => {
    fetchUserFolders();
  }, [currentUserId]);

  const fetchUserFolders = async () => {
    if (!currentUserId) return;
    try {
      setLoading(true);
      const response = await DataService.get(`folder/list/${currentUserId}`);
      if (response.data.success) {
        setItems(response.data.folders);
      }
    } catch (error) {
      console.error("Error fetching folders:", error);
    } finally {
      setLoading(false);
    }
  };

  // ================= Open Folder =================
  const openFolder = async (folderId) => {
    setCurrentFolderId(folderId);
    setLoadingFiles(true);
    try {
      const [foldersRes, filesRes] = await Promise.all([
        DataService.get(`folder/list/${currentUserId}`),
        DataService.get(`file/user/${currentUserId}`)
      ]);

      let contents = [];

      if (foldersRes.data.success) {
        const subFolders = foldersRes.data.folders
          .filter(f => f.parent_id === folderId)
          .map(f => ({
            id: `folder_${f.folder_id}`,
            folder_id: f.folder_id,
            name: f.name,
            type: "folder",
            is_starred: false,
            starred: false,
            parent_id: f.parent_id,
            permission: "edit",
            isOwner: true,
            shared: false,
            createdAt: f.created_date,
          }));
        contents = [...contents, ...subFolders];
      }

      if (filesRes.data.success) {
        const files = filesRes.data.files
          .filter(f => f.folder_id === folderId)
          .map(f => ({
            id: `file_${f.file_id}`,
            file_id: f.file_id,
            name: f.name,
            type: "file",
            mimeType: getFileMimeType(f.name),
            folder_id: f.folder_id,
            starred: false,
            permission: "edit",
            isOwner: true,
            shared: false,
            createdAt: f.created_date,
          }));
        contents = [...contents, ...files];
      }

      setFolderFiles(contents);
    } catch (error) {
      console.error("Error opening folder:", error);
    } finally {
      setLoadingFiles(false);
    }
  };

  const goBack = () => {
    setCurrentFolderId(null);
    setFolderFiles([]);
  };

  // ================= Helper =================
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

  const getFileIcon = (file) => {
    if (file.type === "folder") return <FolderIcon className="text-green-600" size={22} />;
    if (file.mimeType?.includes("image")) return <FileImage className="text-green-500" size={22} />;
    if (file.mimeType?.includes("pdf")) return <FileText className="text-red-500" size={22} />;
    return <File className="text-gray-500" size={22} />;
  };

  // ================= Actions =================
  const toggleStar = async (folder) => {
    try {
      const endpoint = 'star/folder';
      if (folder.is_starred || folder.starred) {
        await DataService.delete(endpoint, {
          data: { user_id: currentUserId, folder_id: folder.folder_id }
        });
      } else {
        await DataService.post(endpoint, {
          user_id: currentUserId,
          folder_id: folder.folder_id
        });
      }
      setItems(prev => prev.map(f =>
        f.folder_id === folder.folder_id ? { ...f, is_starred: !f.is_starred } : f
      ));
      setFolderFiles(prev => prev.map(f =>
        f.folder_id === folder.folder_id ? { ...f, starred: !f.starred } : f
      ));
    } catch (error) {
      alert("Star update failed");
    }
    setActiveMenu(null);
  };

  const handleDownload = async (folder) => {
    try {
      const folderContents = folderFiles.filter(
        (f) => f.folder_id === folder.folder_id && f.type === "file"
      );

      if (folderContents.length === 0) {
        alert("This folder is empty or contains no downloadable files.");
        return;
      }

      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();

      for (const f of folderContents) {
        try {
          const res = await DataService.get(`files/download/${f.file_id}`, {
            responseType: "blob",
          });
          zip.file(f.name, res.data);
        } catch (err) {
          console.error(`Failed to fetch file: ${f.name}`, err);
        }
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      const url = window.URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${folder.name}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (e) {
      alert("Download failed");
    }
    setActiveMenu(null);
  };

  const handleDelete = async (folder) => {
    if (window.confirm(`Delete "${folder.name}"?`)) {
      try {
        const response = await DataService.delete(`folder/delete/${folder.folder_id}`);
        if (response.data.success) {
          setItems(prev => prev.filter(f => f.folder_id !== folder.folder_id));
          setFolderFiles(prev => prev.filter(f => f.folder_id !== folder.folder_id));
        }
      } catch (e) {
        alert("Delete failed");
      }
    }
    setActiveMenu(null);
  };

  const handleRename = async (folder) => {
    const newName = prompt("Enter new name:", folder.name);
    if (!newName || newName === folder.name) return;
    try {
      const response = await DataService.put('folder/rename', {
        folder_id: folder.folder_id,
        new_name: newName
      });
      if (response.data.success) {
        setItems(prev => prev.map(f =>
          f.folder_id === folder.folder_id ? { ...f, name: newName } : f
        ));
        setFolderFiles(prev => prev.map(f =>
          f.folder_id === folder.folder_id ? { ...f, name: newName } : f
        ));
      }
    } catch (e) {
      alert("Rename failed");
    }
    setActiveMenu(null);
  };
  const handleFileUpload = async (e) => {
    const selectedFiles = Array.from(e.target.files);

    for (const file of selectedFiles) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('uploader_id', currentUserId);

        if (currentFolderId) {
          formData.append('folder_id', currentFolderId);
        }

        const response = await DataService.post('file/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (response.data.success) {
          const newFile = {
            id: `file_${response.data.file_id}`,
            file_id: response.data.file_id,
            name: file.name,
            type: "file",
            mimeType: file.type || getFileMimeType(file.name),
            folder_id: currentFolderId,
            starred: false,
            permission: "edit",
            isOwner: true,
            shared: false,
            createdAt: new Date(),
            apiPath: response.data.path,
          };
          setFolderFiles(prev => [...prev, newFile]);
        }
      } catch (error) {
        console.error('Error uploading file:', error);
        alert(`Failed to upload ${file.name}`);
      }
    }
    e.target.value = "";
  };
  const handleCreateFolder = async (folderName) => {
    try {
      const folderData = {
        name: folderName,
        owner_id: currentUserId,
        parent_id: currentFolderId ?? null
      };

      const response = await DataService.post('folder/create', folderData);

      if (response.data.success) {
        const newFolder = {
          folder_id: response.data.folder_id,
          name: folderName,
          type: "folder",
          is_starred: false,
          created_date: new Date(),
          created_time: new Date().toLocaleTimeString(),
        };

        // Root mein ho tu items mein add karo, folder open ho tu folderFiles mein
        if (currentFolderId === null) {
          setItems(prev => [...prev, newFolder]);
        } else {
          setFolderFiles(prev => [...prev, {
            id: `folder_${response.data.folder_id}`,
            folder_id: response.data.folder_id,
            name: folderName,
            type: "folder",
            starred: false,
            permission: "edit",
            isOwner: true,
            shared: false,
            createdAt: new Date(),
          }]);
        }
        setModalOpen(false);
      }
    } catch (error) {
      alert('Failed to create folder');
    }
  };
  return (
    <div className="p-6 min-h-screen bg-green-50 relative">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-gray-800">My Folders</h1>
        <input
          type="file"
          multiple
          ref={fileInputRef}
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          onClick={() => setModalOpen(true)}
          className="border border-green-800 text-green-800 px-4 py-2 rounded-lg hover:bg-green-50"
        >
          New Folder
        </button>
      </div>
      {/* Back Button */}
      {currentFolderId !== null && (
        <button
          onClick={goBack}
          className="flex items-center gap-2 text-green-700 font-semibold mb-4"
        >
          <ArrowLeft size={18} /> Back
        </button>
      )}

      {/* ===== FOLDER OPEN: Show Contents ===== */}
      {currentFolderId !== null && (
        <div className="mb-6">

          {/* Share Folder Button — Home.jsx ki tarah */}
          <div className="flex justify-end mb-4 gap-3">
            {/* NEW: Upload File button */}
            <button
              onClick={() => fileInputRef.current.click()}
              className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
            >
              Upload File
            </button>
            <button
              onClick={() => {
                const currentFolder = items.find(
                  (f) => f.folder_id === currentFolderId
                );
                if (currentFolder) {
                  setSelectedFolder({ ...currentFolder, starred: currentFolder.is_starred });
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

          <div className="bg-white rounded-xl shadow">
            {loadingFiles ? (
              <div className="p-10 flex justify-center items-center gap-2 text-green-700">
                <Loader2 className="animate-spin" /> Loading...
              </div>
            ) : folderFiles.length > 0 ? (
              folderFiles.map((file) => {
                const isMenuOpen = activeMenu === (file.file_id || file.folder_id);
                const hasEditPermission = file.permission === "edit" || file.isOwner;
                const hasViewPermission = file.permission === "view" || hasEditPermission;

                return (
                  <div
                    key={file.id}
                    className="flex items-center justify-between px-6 py-4 border-b hover:bg-green-50 relative"
                  >
                    {/* Name + Icon */}
                    <div
                      className="flex items-center gap-3 flex-1 cursor-pointer"
                      onClick={() =>
                        file.type === "folder" ? openFolder(file.folder_id) : null
                      }
                    >
                      {getFileIcon(file)}
                      <span className="font-medium text-gray-800">{file.name}</span>
                    </div>

                    {/* Date & Time — Home.jsx ki tarah */}
                    <div className="hidden md:flex flex-col text-right mr-8 w-32">
                      <span className="text-sm text-gray-600">
                        {file.createdAt ? new Date(file.createdAt).toLocaleDateString() : ""}
                      </span>
                      <span className="text-xs text-gray-400">
                        {file.createdAt ? new Date(file.createdAt).toLocaleTimeString() : ""}
                      </span>
                    </div>

                    {/* 3-dot Menu */}
                    <div className="relative">
                      <button
                        onClick={() =>
                          setActiveMenu(
                            isMenuOpen ? null : (file.file_id || file.folder_id)
                          )
                        }
                        className="p-2 hover:bg-green-100 rounded-full text-gray-500"
                      >
                        <MoreVertical size={18} />
                      </button>

                      {isMenuOpen && (
                        <FileActionMenu
                          file={file}
                          hasEditPermission={hasEditPermission}
                          hasViewPermission={hasViewPermission}
                          onStar={toggleStar}
                          onDownload={handleDownload}
                          onShare={(f) => {
                            setSelectedFolder(f);
                            setShareModalOpen(true);
                            setActiveMenu(null);
                          }}
                          onRename={handleRename}
                          onDelete={handleDelete}
                        />
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-6 text-center text-gray-500">
                This folder is empty.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== ROOT: Show All Folders ===== */}
      {currentFolderId === null && (
        <div className="bg-white rounded-xl shadow">
          {loading ? (
            <div className="p-10 flex justify-center items-center gap-2 text-green-700">
              <Loader2 className="animate-spin" /> Loading folders...
            </div>
          ) : items.length > 0 ? (
            items.map((item) => {
              const dateStr = new Date(item.created_date).toLocaleDateString();
              const timeStr = item.created_time || "";
              const isMenuOpen = activeMenu === item.folder_id;

              return (
                <div
                  key={item.folder_id}
                  className="flex items-center justify-between px-6 py-4 border-b hover:bg-green-50 relative"
                >
                  {/* Name + Icon */}
                  <div
                    className="flex items-center gap-3 flex-1 cursor-pointer"
                    onClick={() => openFolder(item.folder_id)}
                  >
                    <FolderIcon className="text-green-600" size={22} />
                    <span className="font-medium text-gray-800">{item.name}</span>
                  </div>

                  {/* Date & Time */}
                  <div className="hidden md:flex flex-col text-right mr-8 w-32">
                    <span className="text-sm text-gray-600">{dateStr}</span>
                    <span className="text-xs text-gray-400">{timeStr}</span>
                  </div>

                  {/* 3-dot Menu */}
                  <div className="relative">
                    <button
                      onClick={() =>
                        setActiveMenu(isMenuOpen ? null : item.folder_id)
                      }
                      className="p-2 hover:bg-green-100 rounded-full text-gray-500"
                    >
                      <MoreVertical size={18} />
                    </button>

                    {isMenuOpen && (
                      <FileActionMenu
                        file={{ ...item, starred: item.is_starred }}
                        hasEditPermission={true}
                        hasViewPermission={true}
                        onStar={toggleStar}
                        onDownload={handleDownload}
                        onShare={(folder) => {
                          setSelectedFolder(folder);
                          setShareModalOpen(true);
                          setActiveMenu(null);
                        }}
                        onRename={handleRename}
                        onDelete={handleDelete}
                      />
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-10 text-center text-gray-500">No folders found.</div>
          )}
        </div>
      )}

      <NewFolderModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreateFolder}
      />

      {/* Share Modal */}
      {shareModalOpen && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50">
          <ShareModal
            isOpen={shareModalOpen}
            file={selectedFolder}
            onClose={() => setShareModalOpen(false)}
            onSend={(data) => console.log("Sharing folder:", data)}
          />
        </div>
      )}
    </div>
  );
}