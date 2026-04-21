import { useRef, useState, useEffect } from "react";
import NewFolderModal from "../component/modal/newfoldermodal";
import FileActionMenu from "../component/modal/fileActionMenu";
import ShareModal from "../component/modal/shareModal";
import FolderMembersModal from "../component/modal/folderMembersModal";
import {
  Folder, FileText, Share2, FileImage, File, X, ArrowLeft, MoreVertical,
} from "lucide-react";
import DataService from "../service/axios";

function Home() {
  const [files, setFiles] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [activeFile, setActiveFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [activeMenu, setActiveMenu] = useState({ id: null, section: null });
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [starredFileIds, setStarredFileIds] = useState([]);
  const [folderMembers, setFolderMembers] = useState({});
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [selectedMembersFolder, setSelectedMembersFolder] = useState(null);

  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  const fileInputRef = useRef();
  const folderInputRef = useRef();
  const folderFileInputRef = useRef();

  useEffect(() => {
    const loadData = async () => {
      if (!currentUserId) return;
      await fetchFiles();
      await fetchStarredFiles();
      checkForSharedItem();
    };
    loadData();
  }, [currentUserId]);

  // ============================================================
  // Avatar helpers
  // ============================================================
  const getAvatarColor = (name = "") => {
    const colors = ["bg-red-500", "bg-orange-500", "bg-purple-500", "bg-blue-500", "bg-green-500"];
    return colors[name.charCodeAt(0) % colors.length];
  };

  const getInitials = (name = "") =>
    name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);

  const fetchFolderMembers = async (folderId) => {
    if (folderMembers[folderId]) return;
    try {
      const res = await DataService.get(`share-folder/members/${folderId}`);
      if (res.data.success) {
        setFolderMembers(prev => ({ ...prev, [folderId]: res.data.members }));
      }
    } catch (e) { /* silently fail */ }
  };

  // ============================================================
  // fetchFiles
  // ============================================================
  const fetchFiles = async () => {
    try {
      setLoading(true);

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
        // fetch members for own folders
        folders.forEach(f => fetchFolderMembers(f.folder_id));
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

      // Shared FILES
      try {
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
              permission: sf.can_edit ? "edit" : "view",
              isOwner: false,
              sharedBy: sf.shared_by,
              shareId: null,
            }));
          allItems = [...allItems, ...sharedFiles];
        }
      } catch (e) {
        console.warn("Could not load shared files:", e.message);
      }

      // Shared FOLDERS
      try {
        const sharedFolderRes = await DataService.get(`share-folder/folders-with-me/${currentUserId}`);
        if (sharedFolderRes.data.success && sharedFolderRes.data.folders?.length > 0) {
          const sharedFolders = sharedFolderRes.data.folders
            .filter(sf => !allItems.find(a => a.folder_id === sf.folder_id))
            .map(sf => ({
              id: `folder_${sf.folder_id}`,
              folder_id: sf.folder_id,
              name: sf.name,
              type: "folder",
              parentId: null,
              starred: false,
              shared: true,
              createdAt: new Date(),
              permission: sf.can_edit ? "edit" : "view",
              isOwner: false,
              sharedBy: sf.shared_by,
            }));
          allItems = [...allItems, ...sharedFolders];
          // ✅ ADD THIS LINE — fetch members for shared folders too
          sharedFolders.forEach(f => fetchFolderMembers(f.folder_id));
        }
      } catch (e) {
        console.warn("Could not load shared folders:", e.message);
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
        setFiles(prev => prev.map(file => ({ ...file, starred: starredIds.includes(file.file_id) })));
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
        const existingFile = files.find(f => f.file_id === item.file_id);
        if (!existingFile) {
          setFiles(prev => [...prev, {
            id: item.id, file_id: item.file_id, name: item.name, type: item.type,
            mimeType: getFileMimeType(item.name), parentId: null, starred: false, shared: true,
            createdAt: new Date(), permission: item.permission, isOwner: false,
            sharedBy: item.sharedBy, shareId: item.shareId,
          }]);
        }
        localStorage.removeItem('selectedSharedItem');
      } catch (error) {
        console.error('Error parsing shared item:', error);
      }
    }
  };

  const getFileMimeType = (fileName) => {
    const extension = fileName?.split('.').pop()?.toLowerCase();
    const mimeTypes = {
      'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png',
      'gif': 'image/gif', 'webp': 'image/webp', 'svg': 'image/svg+xml',
      'bmp': 'image/bmp', 'ico': 'image/x-icon',
      'pdf': 'application/pdf',
      'txt': 'text/plain', 'csv': 'text/csv', 'html': 'text/html',
      'htm': 'text/html', 'xml': 'text/xml', 'json': 'application/json',
      'md': 'text/markdown',
      'doc': 'application/msword',
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'xls': 'application/vnd.ms-excel',
      'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'ppt': 'application/vnd.ms-powerpoint',
      'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'mp4': 'video/mp4', 'webm': 'video/webm', 'ogg': 'video/ogg',
      'mov': 'video/quicktime', 'avi': 'video/x-msvideo',
      'mp3': 'audio/mpeg', 'wav': 'audio/wav', 'aac': 'audio/aac',
      'zip': 'application/zip', 'rar': 'application/x-rar-compressed',
    };
    return mimeTypes[extension] || 'application/octet-stream';
  };

  // ============================================================
  // Upload
  // ============================================================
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
        if (currentFolderId) {
          const rawFolderId = currentFolderId.toString().replace("folder_", "");
          formData.append('folder_id', rawFolderId);
        }
        await DataService.post('file/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } catch (error) {
        alert(`Failed to upload ${file.name}`);
      }
    }
    if (currentFolderId) {
      await openFolder(currentFolderId);
    } else {
      await fetchFiles();
    }
    setLoading(false);
    e.target.value = "";
  };

  const handleFolderUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files);
    const folderStructure = {};
    const newFiles = [];
    setLoading(true);

    uploadedFiles.forEach((file) => {
      const pathParts = file.webkitRelativePath.split('/');
      let currentParentId = currentFolderId;
      for (let i = 0; i < pathParts.length - 1; i++) {
        const folderName = pathParts.slice(0, i + 1).join('/');
        if (!folderStructure[folderName]) {
          const folderId = `folder_${Date.now()}_${Math.random()}`;
          folderStructure[folderName] = {
            id: folderId, name: pathParts[i], type: "folder",
            parentId: currentParentId, starred: false, shared: false,
            createdAt: new Date(), permission: "edit", isOwner: true,
          };
          currentParentId = folderId;
        } else {
          currentParentId = folderStructure[folderName].id;
        }
      }
    });

    Object.values(folderStructure).forEach(folder => newFiles.push(folder));

    uploadedFiles.forEach((file) => {
      const pathParts = file.webkitRelativePath.split('/');
      let parentFolderId = currentFolderId;
      if (pathParts.length > 1) {
        const parentFolderPath = pathParts.slice(0, -1).join('/');
        if (folderStructure[parentFolderPath]) parentFolderId = folderStructure[parentFolderPath].id;
      }
      newFiles.push({
        id: `file_${Date.now()}_${Math.random()}`,
        name: pathParts[pathParts.length - 1], type: "file",
        mimeType: file.type || getFileMimeType(file.name),
        parentId: parentFolderId, starred: false, shared: false,
        createdAt: new Date(), file: file, permission: "edit", isOwner: true,
      });
    });

    setFiles((prev) => [...prev, ...newFiles]);
    setLoading(false);
    e.target.value = "";
  };

  // ============================================================
  // openFolder — also fetches members for sub-folders
  // ============================================================
  const openFolder = async (id) => {
    setCurrentFolderId(id);
    try {
      const [foldersRes, folderFilesRes] = await Promise.all([
        DataService.get(`folder/list/${currentUserId}`),
        DataService.get(`file/folder/${id}`),
      ]);

      let allItems = [];

      if (foldersRes.data.success) {
        const subFolders = foldersRes.data.folders
          .filter(f => f.parent_id === id)
          .map(f => ({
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
        allItems = [...allItems, ...subFolders];
        // ✅ fetch members for sub-folders inside open folder
        subFolders.forEach(f => fetchFolderMembers(f.folder_id));
      }

      if (folderFilesRes.data.success) {
        const folderFiles = folderFilesRes.data.files.map(apiFile => ({
          id: `file_${apiFile.file_id}`,
          file_id: apiFile.file_id,
          name: apiFile.name,
          type: "file",
          mimeType: getFileMimeType(apiFile.name),
          parentId: id,
          starred: false,
          shared: false,
          createdAt: apiFile.created_date,
          apiPath: apiFile.path,
          permission: apiFile.uploader_id === parseInt(currentUserId) ? "edit" : "view",
          isOwner: apiFile.uploader_id === parseInt(currentUserId),
        }));
        allItems = [...allItems, ...folderFiles];
      }

      setFiles(prev => {
        const rootItems = prev.filter(f => f.parentId !== id && f.parentId !== `folder_${id}`);
        return [...rootItems, ...allItems];
      });

    } catch (error) {
      console.error("Error opening folder:", error);
    }
  };

  const goBack = () => {
    const parent = files.find((f) => f.folder_id === currentFolderId);
    setCurrentFolderId(parent?.parentId ?? null);
  };

  // ============================================================
  // Folder Create
  // ============================================================
  const handleCreateFolder = async (folderName) => {
    try {
      setLoading(true);
      const response = await DataService.post('folder/create', {
        name: folderName, owner_id: currentUserId, parent_id: currentFolderId
      });
      if (response.data.success) {
        const newFolder = {
          id: response.data.folder_id,
          folder_id: response.data.folder_id,
          name: folderName, type: "folder",
          parentId: currentFolderId, starred: false, shared: false,
          createdAt: new Date(), permission: "edit", isOwner: true,
        };
        setFiles((prev) => [...prev, newFolder]);
        setModalOpen(false);
      }
    } catch (error) {
      alert('Failed to create folder on server');
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // Preview
  // ============================================================
  const handleOpenFile = async (file) => {
    setActiveFile(file);
    setPreviewUrl(null);
    if (file.file) { setPreviewUrl(URL.createObjectURL(file.file)); return; }
    if (file.file_id) {
      try {
        const response = await DataService.get(`files/download/${file.file_id}`, { responseType: 'blob' });
        const mimeType = file.mimeType || response.data.type || 'application/octet-stream';
        const blob = new Blob([response.data], { type: mimeType });
        setPreviewUrl(URL.createObjectURL(blob));
      } catch (error) {
        console.error('Error previewing file:', error);
      }
    }
  };

  // ============================================================
  // Actions
  // ============================================================
  const toggleStar = async (file) => {
    try {
      const isStarred = file.starred;
      if (file.type === "folder") {
        await DataService.post('folder/star/toggle', { folder_id: file.folder_id, user_id: parseInt(currentUserId) });
      } else {
        if (isStarred) {
          await DataService.delete('star/file', { data: { user_id: parseInt(currentUserId), file_id: file.file_id } });
        } else {
          await DataService.post('star/file', { user_id: parseInt(currentUserId), file_id: file.file_id });
        }
      }
      setFiles(prev => prev.map(f => f.id === file.id ? { ...f, starred: !isStarred } : f));
    } catch { alert('Failed to update star status'); }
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
      const endpoint = file.type === "folder" ? 'folder/rename' : 'files/rename';
      const payload = file.type === "folder"
        ? { folder_id: file.folder_id, new_name: newName }
        : { file_id: file.file_id, new_name: newName, user_id: parseInt(currentUserId) };
      const response = await DataService.put(endpoint, payload);
      if (response.data.success) {
        setFiles(prev => prev.map(f => f.id === file.id ? { ...f, name: newName } : f));
      }
    } catch { alert("Rename failed"); }
    setActiveMenu({ id: null, section: null });
  };

  const handleDelete = async (file) => {
    if (!window.confirm(`Delete "${file.name}"?`)) return;
    try {
      setLoading(true);
      let response;
      if (file.type === "folder") {
        response = await DataService.delete(`folder/delete/${file.folder_id}`);
      } else {
        response = await DataService.delete(`files/delete/${file.file_id}?user_id=${currentUserId}`);
      }
      if (response.data.success) setFiles((prev) => prev.filter((f) => f.id !== file.id));
    } catch { alert('Failed to delete from server'); }
    finally { setLoading(false); }
    setActiveMenu({ id: null, section: null });
  };

  const handleDownload = async (file) => {
    try {
      setLoading(true);
      if (file.type === "folder") {
        const folderContents = files.filter((f) => f.parentId === file.id && f.type === "file");
        if (folderContents.length === 0) { alert("This folder is empty."); return; }
        const JSZip = (await import("jszip")).default;
        const zip = new JSZip();
        for (const f of folderContents) {
          try {
            const res = await DataService.get(`files/download/${f.file_id}`, { responseType: "blob" });
            zip.file(f.name, res.data);
          } catch (err) { console.error(`Failed: ${f.name}`, err); }
        }
        const zipBlob = await zip.generateAsync({ type: "blob" });
        const url = window.URL.createObjectURL(zipBlob);
        const a = document.createElement("a");
        a.href = url; a.download = `${file.name}.zip`;
        document.body.appendChild(a); a.click();
        window.URL.revokeObjectURL(url); document.body.removeChild(a);
        return;
      }
      const response = await DataService.get(`files/download/${file.file_id}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url; a.download = file.name;
      document.body.appendChild(a); a.click();
      window.URL.revokeObjectURL(url); document.body.removeChild(a);
    } catch { alert('Failed to download item'); }
    finally { setLoading(false); setActiveMenu({ id: null, section: null }); }
  };

  // ============================================================
  // Filtering
  // ============================================================
  const recentFiles = files
    .filter((f) => f.parentId === null || f.parentId === undefined)
    .filter((f) => f.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const starredFiles = files
    .filter((f) => f.starred)
    .filter((f) => f.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const sharedFiles = files
    .filter((f) => f.shared === true && f.isOwner === false)
    .filter((f) => f.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const folderFiles = files
    .filter((f) => f.parentId === currentFolderId)
    .filter((f) => f.name.toLowerCase().includes(searchTerm.toLowerCase()));

  // ============================================================
  // Icons
  // ============================================================
  const getFileIcon = (file) => {
    if (file.type === "folder") return <Folder className="text-green-600" size={22} />;
    if (file.mimeType?.includes("image")) return <FileImage className="text-green-500" size={22} />;
    if (file.mimeType?.includes("pdf")) return <FileText className="text-red-500" size={22} />;
    return <File className="text-gray-500" size={22} />;
  };

  // ============================================================
  // AvatarStack — reusable inside FileRow
  // ============================================================
  const AvatarStack = ({ folderId }) => {
    const members = folderMembers[folderId] || [];
    if (members.length === 0) return null;

    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          const folder = files.find(f => f.folder_id === folderId);
          setSelectedMembersFolder(folder);
          setMembersModalOpen(true);
        }}
        className="flex items-center hover:opacity-80 transition mr-6"
        title="View shared members"
      >
        <div className="flex -space-x-2">
          {members.slice(0, 3).map((member, idx) => (
            <div
              key={idx}
              className={`w-7 h-7 rounded-full ${getAvatarColor(member.name)} text-white text-xs font-bold flex items-center justify-center ring-2 ring-white`}
              title={member.name}
            >
              {getInitials(member.name)}
            </div>
          ))}
          {members.length > 3 && (
            <div className="w-7 h-7 rounded-full bg-gray-400 text-white text-xs font-bold flex items-center justify-center ring-2 ring-white">
              +{members.length - 3}
            </div>
          )}
        </div>
      </button>
    );
  };

  // ============================================================
  // FileRow
  // ============================================================
  const FileRow = ({ file, section }) => {
    const isOpen = activeMenu.id === file.id && activeMenu.section === section;
    const hasEditPermission = file.permission === "edit" || file.isOwner;
    const hasViewPermission = file.permission === "view" || hasEditPermission;

    return (
      <div className="flex items-center justify-between px-6 py-4 border-b hover:bg-green-50 relative">

        {/* Name + Icon */}
        <div
          className="flex items-center gap-3 cursor-pointer flex-1"
          onClick={() => file.type === "folder" ? openFolder(file.folder_id) : handleOpenFile(file)}
        >
          {getFileIcon(file)}
          <div>
            <span className="font-medium text-gray-800 hover:text-green-700">{file.name}</span>
            {file.shared && !file.isOwner && (
              <p className="text-xs text-gray-500">
                Shared by {file.sharedBy} • {file.permission === "edit" ? "Can Edit" : "Can View"}
              </p>
            )}
          </div>
        </div>

        {/* ✅ Avatar Stack — only for folders, only when folder is open (parentId === currentFolderId) or at root */}
        {file.type === "folder" && (
          <AvatarStack folderId={file.folder_id} />
        )}

        {/* Date */}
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
            onClick={() => setActiveMenu(isOpen ? { id: null, section: null } : { id: file.id, section })}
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

  // ============================================================
  // Render
  // ============================================================
  return (
    <div className="min-h-screen bg-green-50 overflow-auto">
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <input
          type="text"
          placeholder="Search files..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-green-100 px-4 py-2 rounded-lg w-1/3 focus:ring-2 focus:ring-green-900 outline-none"
        />
        <div className="flex gap-3">
          <button onClick={handleUploadClick} disabled={loading}
            className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50">
            {loading ? "Uploading..." : "Upload File"}
          </button>
          <button onClick={handleFolderUploadClick} disabled={loading}
            className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50">
            {loading ? "Uploading..." : "Upload Folder"}
          </button>
          <button onClick={() => setModalOpen(true)}
            className="border border-green-800 text-green-800 px-4 py-2 rounded-lg hover:bg-green-50">
            New Folder
          </button>
        </div>
      </header>

      <input type="file" multiple ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="*/*" />
      <input type="file" ref={folderInputRef} onChange={handleFolderUpload} className="hidden" webkitdirectory="" directory="" multiple />
      <input type="file" multiple ref={folderFileInputRef} onChange={handleFileUpload} className="hidden" />

      {currentFolderId !== null && (
        <div className="max-w-6xl mx-auto mt-4">
          <button onClick={goBack} className="flex items-center gap-2 text-green-700 font-semibold">
            <ArrowLeft size={18} /> Back
          </button>
        </div>
      )}

      {/* FOLDER OPEN */}
      {currentFolderId !== null && (
        <div className="max-w-6xl mx-auto mt-6">
          <div className="flex justify-end mb-4 gap-3">
            <button onClick={handleFolderFileUploadClick} disabled={loading}
              className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50">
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
              <Share2 size={18} /> Share Folder
            </button>
          </div>
          <section className="bg-white rounded-xl shadow">
            {folderFiles.length > 0 ? (
              folderFiles.map((file) => <FileRow key={file.id} file={file} section="folder" />)
            ) : (
              <div className="p-6 text-gray-500 text-center">No files or folders in this folder yet.</div>
            )}
          </section>
        </div>
      )}

      {/* ROOT VIEW */}
      {currentFolderId === null && (
        <>
          <section className="max-w-6xl mx-auto mt-6 bg-white rounded-xl shadow">
            <h2 className="px-6 py-4 font-bold bg-green-100 border-b">Recent</h2>
            {recentFiles.length > 0 ? (
              recentFiles.map((file) => <FileRow key={file.id} file={file} section="recent" />)
            ) : (
              <div className="p-6 text-gray-500 text-center">{loading ? "Loading..." : "No recent files found."}</div>
            )}
          </section>

          <section className="max-w-6xl mx-auto mt-8 bg-white rounded-xl shadow">
            <h2 className="px-6 py-4 font-bold bg-green-100 border-b">Starred</h2>
            {starredFiles.length > 0 ? (
              starredFiles.map((file) => <FileRow key={file.id} file={file} section="starred" />)
            ) : (
              <div className="p-6 text-gray-500 text-center">No starred files yet.</div>
            )}
          </section>

          <section className="max-w-6xl mx-auto mt-8 mb-20 bg-white rounded-xl shadow">
            <h2 className="px-6 py-4 font-bold bg-green-100 border-b">Shared with Me</h2>
            {sharedFiles.length > 0 ? (
              sharedFiles.map((file) => <FileRow key={file.id} file={file} section="shared" />)
            ) : (
              <div className="p-6 text-gray-500 text-center">No shared files or folders yet.</div>
            )}
          </section>
        </>
      )}

      {/* PREVIEW MODAL */}
      {activeFile && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white w-4/5 h-4/5 rounded-xl flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <span className="font-semibold">{activeFile.name}</span>
              <button onClick={() => { setActiveFile(null); setPreviewUrl(null); }}><X /></button>
            </div>
            <div className="flex-1 bg-gray-100 overflow-auto p-4">
              {previewUrl ? (
                activeFile.mimeType?.startsWith("image/") ? (
                  <img src={previewUrl} className="max-w-full h-auto mx-auto" alt={activeFile.name} />
                ) : activeFile.mimeType === "application/pdf" ? (
                  <iframe src={previewUrl} className="w-full h-full min-h-[600px]" title="preview" />
                ) : activeFile.mimeType?.startsWith("text/") || activeFile.mimeType === "application/json" ? (
                  <iframe src={previewUrl} className="w-full h-full min-h-[600px]" title="preview" />
                ) : activeFile.mimeType?.startsWith("video/") ? (
                  <video src={previewUrl} controls className="max-w-full mx-auto max-h-[600px]" />
                ) : activeFile.mimeType?.startsWith("audio/") ? (
                  <audio src={previewUrl} controls className="w-full mt-10" />
                ) : activeFile.mimeType?.includes("word") || activeFile.mimeType?.includes("officedocument") ||
                  activeFile.mimeType?.includes("ms-excel") || activeFile.mimeType?.includes("ms-powerpoint") ||
                  activeFile.mimeType?.includes("zip") || activeFile.mimeType?.includes("rar") ? (
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <p className="text-gray-600">This file type can't be previewed in the browser.</p>
                    <button onClick={() => handleDownload(activeFile)}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
                      Download to Open
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <p className="text-gray-600">Preview not available for this file type.</p>
                    <button onClick={() => handleDownload(activeFile)}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700">
                      Download to Open
                    </button>
                  </div>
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
          setFiles((prev) => prev.map((f) => f.id === fileId ? { ...f, shared: true } : f));
        }}
      />

      <NewFolderModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreateFolder}
      />

      {/* ✅ Members Modal */}
      <FolderMembersModal
        isOpen={membersModalOpen}
        onClose={() => { setMembersModalOpen(false); setSelectedMembersFolder(null); }}
        folder={selectedMembersFolder}
      />
    </div>
  );
}

export default Home;