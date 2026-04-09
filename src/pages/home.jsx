import { useRef, useState, useEffect } from "react";

import NewFolderModal from "../component/modal/newfoldermodal";
import FileActionMenu from "../component/modal/fileActionMenu";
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
  const [previewUrl, setPreviewUrl] = useState(null); // NEW
  const [activeMenu, setActiveMenu] = useState({
    id: null,
    section: null,
  });
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [starredFileIds, setStarredFileIds] = useState([]);

  // User ID - You can get this from localStorage, props, or context
  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  const fileInputRef = useRef();
  const folderInputRef = useRef();
  const folderFileInputRef = useRef();
  // ================= Load Files on Component Mount =================
  useEffect(() => {
    const loadData = async () => {
      if (!currentUserId) {
        console.error("User not found in localStorage");
        return;
      }

      await fetchFiles();
      await fetchStarredFiles();
      checkForSharedItem();
    };

    loadData();
  }, [currentUserId]);

 const fetchFiles = async () => {
  try {
    setLoading(true);

    // Own folders and files — these must work
    const [foldersRes, filesRes] = await Promise.all([
      DataService.get(`folder/list/${currentUserId}`),
      DataService.get(`file/user/${currentUserId}`),
    ]);

    let allItems = [];

    if (foldersRes.data.success) {
      const folders = foldersRes.data.folders.map(f => ({
        id: `folder_${f.folder_id}`,
        folder_id: f.folder_id,
        name: f.name,
        type: "folder",
        parentId: f.parent_id,
        starred: false,
        shared: false,
        createdAt: f.created_date,
        isOwner: true,
        permission: "edit",
      }));
      allItems = [...allItems, ...folders];
    }

    if (filesRes.data.success) {
      const userFiles = filesRes.data.files.map(apiFile => ({
        id: `file_${apiFile.file_id}`,
        file_id: apiFile.file_id,
        name: apiFile.name,
        type: "file",
        mimeType: getFileMimeType(apiFile.name),
        parentId: apiFile.folder_id,
        starred: false,
        shared: false,
        createdAt: apiFile.created_date,
        apiPath: apiFile.path,
        permission: "edit",
        isOwner: true,
      }));
      allItems = [...allItems, ...userFiles];
    }

    // ✅ Shared files — isolated try/catch so it never breaks own files
    // ✅ CORRECT endpoint + correct field mapping matching your backend
const sharedRes = await DataService.get(`share/shared-with-me/${currentUserId}`);
if (sharedRes.data.success && sharedRes.data.files?.length > 0) {
  const sharedFiles = sharedRes.data.files
    .filter(sf => !allItems.find(a => a.file_id === sf.file_id))
    .map(sf => ({
      id: `file_${sf.file_id}`,
      file_id: sf.file_id,
      name: sf.name,
      type: "file",
      mimeType: getFileMimeType(sf.name),
      parentId: null,
      starred: false,
      shared: true,
      createdAt: new Date(),
      apiPath: sf.path,
      permission: sf.can_edit ? "edit" : "view",  // ✅ backend returns can_edit boolean
      isOwner: false,
      sharedBy: sf.shared_by,                      // ✅ backend returns shared_by (user_id)
      shareId: null,
    }));
  allItems = [...allItems, ...sharedFiles];
}

    setFiles(allItems);
  } catch (error) {
    console.error("Error fetching data:", error);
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
  const handleFolderFileUploadClick = () => folderFileInputRef.current.click();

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
          const rawFolderId = currentFolderId.toString().replace("folder_", "");
          formData.append('folder_id', rawFolderId);
        }

        const response = await DataService.post('file/upload', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        if (response.data.success) {
          // Add uploaded file to local state
          const newFile = {
            id: `file_${response.data.file_id}`,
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
  // ================= Folder Create =================
  const handleCreateFolder = async (folderName) => {
    try {
      setLoading(true);

      // Backend model ke mutabiq data prepare karein
      const folderData = {
        name: folderName,
        owner_id: currentUserId,
        parent_id: currentFolderId // Agar root par hai to null jayega
      };

      const response = await DataService.post('folder/create', folderData);

      if (response.data.success) {
        // Local state update karein taake UI foran change ho
        const newFolder = {
          id: response.data.folder_id, // API se aya hua real ID
          folder_id: response.data.folder_id,
          name: folderName,
          type: "folder",
          parentId: currentFolderId,
          starred: false,
          shared: false,
          createdAt: new Date(),
          permission: "edit",
          isOwner: true,
        };

        setFiles((prev) => [...prev, newFolder]);
        setModalOpen(false); // Modal band kar dein
      }
    } catch (error) {
      console.error('Error creating folder:', error);
      alert('Failed to create folder on server');
    } finally {
      setLoading(false);
    }
  };

  // ================= Navigation =================
 const openFolder = async (id) => {
  setCurrentFolderId(id);
  try {
    const [foldersRes, filesRes] = await Promise.all([
      DataService.get(`folder/list/${currentUserId}`),
      DataService.get(`file/user/${currentUserId}`),
    ]);

    let allItems = [];

    if (foldersRes.data.success) {
      const folders = foldersRes.data.folders.map(f => ({
        id: `folder_${f.folder_id}`,
        folder_id: f.folder_id,
        name: f.name,
        type: "folder",
        parentId: f.parent_id,
        starred: false,
        shared: false,
        createdAt: f.created_date,
        isOwner: true,
        permission: "edit",
      }));
      allItems = [...allItems, ...folders];
    }

    if (filesRes.data.success) {
      const userFiles = filesRes.data.files.map(apiFile => ({
        id: `file_${apiFile.file_id}`,
        file_id: apiFile.file_id,
        name: apiFile.name,
        type: "file",
        mimeType: getFileMimeType(apiFile.name),
        parentId: apiFile.folder_id,
        starred: false,
        shared: false,
        createdAt: apiFile.created_date,
        apiPath: apiFile.path,
        permission: "edit",
        isOwner: true,
      }));
      allItems = [...allItems, ...userFiles];
    }

    // ✅ Same isolated catch here too
    try {
      const sharedRes = await DataService.get(`share/received/${currentUserId}`);
      if (sharedRes.data.success && sharedRes.data.files?.length > 0) {
        const sharedFiles = sharedRes.data.files
          .filter(sf => !allItems.find(a => a.file_id === sf.file_id))
          .map(sf => ({
            id: `file_${sf.file_id}`,
            file_id: sf.file_id,
            name: sf.name,
            type: "file",
            mimeType: getFileMimeType(sf.name),
            parentId: null,
            starred: false,
            shared: true,
            createdAt: sf.created_date,
            apiPath: sf.path,
            permission: sf.permission,
            isOwner: false,
            sharedBy: sf.shared_by_name,
            shareId: sf.share_id,
          }));
        allItems = [...allItems, ...sharedFiles];
      }
    } catch (sharedErr) {
      console.warn("Could not load shared files:", sharedErr.message);
    }

    setFiles(allItems);
  } catch (error) {
    console.error("Error refreshing files:", error);
  }
};

  const goBack = () => {
    const parent = files.find((f) => f.folder_id === currentFolderId);
    setCurrentFolderId(parent?.parentId ?? null);
  };

  // ================= Open File for Preview =================
  const handleOpenFile = async (file) => {
    setActiveFile(file);
    setPreviewUrl(null);

    if (file.file) {
      const url = URL.createObjectURL(file.file);
      setPreviewUrl(url);
      return;
    }

    if (file.file_id) {
      try {
        const response = await DataService.get(`files/download/${file.file_id}`, {
          responseType: 'blob',
        });

        console.log("=== DEBUG ===");
        console.log("file:", file);
        console.log("response.data:", response.data);
        console.log("response.data.type:", response.data.type);
        console.log("response.data.size:", response.data.size);
        console.log("response.status:", response.status);
        console.log("response.headers:", response.headers);

        const mimeType = file.mimeType || response.data.type || 'application/octet-stream';
        const blob = new Blob([response.data], { type: mimeType });
        const url = URL.createObjectURL(blob);

        console.log("blob:", blob);
        console.log("url:", url);

        setPreviewUrl(url);
      } catch (error) {
        console.error('Full error:', error);
        console.error('Error response:', error.response);
      }
    }
  };

  // ================= Actions =================
  const toggleStar = async (file) => {
    try {
      const isStarred = file.starred;

      if (file.type === "folder") {
        // ✅ FIXED: Folder star uses single toggle endpoint (POST folder/star/toggle)
        await DataService.post('folder/star/toggle', {
          folder_id: file.folder_id,
          user_id: parseInt(currentUserId)
        });
      } else {
        // File star: same as before
        const endpoint = 'star/file';
        if (isStarred) {
          await DataService.delete(endpoint, {
            data: {
              user_id: parseInt(currentUserId),
              file_id: file.file_id
            }
          });
        } else {
          await DataService.post(endpoint, {
            user_id: parseInt(currentUserId),
            file_id: file.file_id
          });
        }
      }

      // UI update
      setFiles(prev => prev.map(f =>
        f.id === file.id ? { ...f, starred: !isStarred } : f
      ));

    } catch (error) {
      console.error('Error toggling star:', error);
      alert('Failed to update star status');
    }
    setActiveMenu({ id: null, section: null });
  };

  const toggleShare = (file) => {
    setSelectedFile(file);
    setShareModalOpen(true);
    setActiveMenu({ id: null, section: null });
  };

  const handleRename = async (file) => {
    const newName = prompt("Enter new name:", file.name);
    if (!newName || newName === file.name) return;

    try {
      // ✅ FIXED: folder rename endpoint same rakha, file rename -> files/rename
      const endpoint = file.type === "folder" ? 'folder/rename' : 'files/rename';
      const payload = file.type === "folder"
        ? { folder_id: file.folder_id, new_name: newName }
        : { file_id: file.file_id, new_name: newName, user_id: parseInt(currentUserId) };

      const response = await DataService.put(endpoint, payload);

      if (response.data.success) {
        setFiles(prev => prev.map(f =>
          f.id === file.id ? { ...f, name: newName } : f
        ));
      }
    } catch (error) {
      alert("Rename failed");
    }
    setActiveMenu({ id: null, section: null });
  };

  const handleDelete = async (file) => {
    if (window.confirm(`Delete "${file.name}"?`)) {
      try {
        setLoading(true);

        let response;

        if (file.type === "folder") {
          // Folder delete endpoint same rakha
          response = await DataService.delete(`folder/delete/${file.folder_id}`);
        } else {
          // ✅ FIXED: files/delete/{file_id}?user_id={user_id}
          response = await DataService.delete(
            `files/delete/${file.file_id}?user_id=${currentUserId}`
          );
        }

        if (response.data.success) {
          setFiles((prev) => prev.filter((f) => f.id !== file.id));
        }
      } catch (error) {
        console.error('Error deleting:', error);
        alert('Failed to delete from server');
      } finally {
        setLoading(false);
      }
    }
    setActiveMenu({ id: null, section: null });
  };

  const handleDownload = async (file) => {
    try {
      setLoading(true);
      let endpoint = "";
      let fileName = file.name;

      if (file.type === "folder") {
        const folderContents = files.filter((f) => f.parentId === file.id && f.type === "file");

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
        a.download = `${file.name}.zip`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        return;
      } else {
        // files/download/{file_id}
        endpoint = `files/download/${file.file_id}`;
      }

      const response = await DataService.get(endpoint, {
        responseType: 'blob'
      });

      // Download process
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

    } catch (error) {
      console.error('Download error:', error);
      alert('Failed to download item');
    } finally {
      setLoading(false);
      setActiveMenu({ id: null, section: null });
    }
  };
  // ================= Filtering =================
  const searchedItems = files.filter((f) =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const recentFiles = files
    .filter((f) => f.parentId === null)
    .filter((f) =>
      f.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const starredFiles = files
    .filter((f) => f.starred)
    .filter((f) =>
      f.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

  const sharedFiles = files
    .filter((f) => f.shared)
    .filter((f) =>
      f.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

  // Files inside the currently open folder
  const folderFiles = files
    .filter((f) => f.parentId === currentFolderId)
    .filter((f) =>
      f.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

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
  const FileRow = ({ file, section }) => {
    const isOpen =
      activeMenu.id === file.id &&
      activeMenu.section === section;

    const hasEditPermission = file.permission === "edit" || file.isOwner;
    const hasViewPermission = file.permission === "view" || hasEditPermission;

    return (
      <div className="flex items-center justify-between px-6 py-4 border-b hover:bg-green-50 relative">
        {/* Name + Icon */}
        <div
          className="flex items-center gap-3 cursor-pointer flex-1"
          onClick={() =>
            file.type === "folder"
              ? openFolder(file.folder_id)  // passes 5 (raw numeric ID)
              : handleOpenFile(file)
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

        {/* Date & Time — Folder component jaisi design */}
        <div className="hidden md:flex flex-col text-right mr-8 w-32 shrink-0">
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
                isOpen
                  ? { id: null, section: null }
                  : { id: file.id, section }
              )
            }
            className="p-2 hover:bg-green-100 rounded-full"
          >
            <MoreVertical size={18} />
          </button>

          {isOpen && (
            <FileActionMenu
              file={file}
              hasEditPermission={hasEditPermission}
              hasViewPermission={hasViewPermission}
              onStar={toggleStar}
              onDownload={handleDownload}
              onShare={toggleShare}
              onRename={handleRename}
              onDelete={handleDelete}
            />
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
          className="bg-green-100 px-4 py-2 rounded-lg w-1/3 focus:ring-2 focus:ring-green-900 outline-none"
        />

        <div className="flex gap-3">
          <button
            onClick={handleUploadClick}
            disabled={loading}
            className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            {loading ? "Uploading..." : "Upload File"}
          </button>

          <button
            onClick={handleFolderUploadClick}
            disabled={loading}
            className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
          >
            {loading ? "Uploading..." : "Upload Folder"}
          </button>

          <button
            onClick={() => setModalOpen(true)}
            className="border border-green-800 text-green-800 px-4 py-2 rounded-lg hover:bg-green-50"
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
      <input
        type="file"
        multiple
        ref={folderFileInputRef}
        onChange={handleFileUpload}
        className="hidden"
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
          <div className="flex justify-end mb-4 gap-3">
            {/* NEW: Upload File button */}
            <button
              onClick={handleFolderFileUploadClick}
              disabled={loading}
              className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50"
            >
              {loading ? "Uploading..." : "Upload File"}
            </button>
            <button
              onClick={() => {
                const currentFolder = files.find((f) => f.folder_id === currentFolderId);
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
              folderFiles.map((file) => (
                <FileRow key={file.id} file={file} section="folder" />
              ))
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
                <FileRow key={file.id} file={file} section="recent" />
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
                <FileRow key={file.id} file={file} section="starred" />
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
                <FileRow key={file.id} file={file} section="shared" />
              ))
            ) : (
              <div className="p-6 text-gray-500 text-center">
                No shared files yet.
              </div>
            )}
          </section>
        </>
      )}

      {/* ================= PREVIEW MODAL ================= */}
      {activeFile && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white w-4/5 h-4/5 rounded-xl flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <span className="font-semibold">{activeFile.name}</span>
              <button
                onClick={() => {
                  setActiveFile(null);
                  setPreviewUrl(null);
                }}
              >
                <X />
              </button>
            </div>

            <div className="flex-1 bg-gray-100 overflow-auto p-4">
              {previewUrl ? (
                activeFile.mimeType?.includes("image") ? (
                  <img
                    src={previewUrl}
                    className="max-w-full h-auto mx-auto"
                    alt={activeFile.name}
                  />
                ) : activeFile.mimeType?.includes("pdf") ? (
                  <iframe
                    src={previewUrl}
                    className="w-full h-full min-h-[600px]"
                    title="preview"
                  />
                ) : activeFile.mimeType?.includes("text") ? (
                  <iframe
                    src={previewUrl}
                    className="w-full h-full min-h-[600px]"
                    title="preview"
                  />
                ) : activeFile.mimeType?.includes("word") ||
                  activeFile.mimeType?.includes("officedocument") ? (
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <p className="text-gray-600">
                      Word documents can't be previewed directly.
                    </p>
                    <button
                      onClick={() => handleDownload(activeFile)}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                    >
                      Download to Open
                    </button>
                  </div>
                ) : (
                  <iframe
                    src={previewUrl}
                    className="w-full h-full min-h-[600px]"
                    title="preview"
                  />
                )
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">Loading preview...</p>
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