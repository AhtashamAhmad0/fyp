import { useEffect, useState, useRef } from "react";
import {
  Folder as FolderIcon, MoreVertical,
  Loader2, Share2, ArrowLeft, File,
  FileText, FileImage
} from "lucide-react";
import DataService from "../service/axios";
import ShareModal from "../component/modal/shareModal";
import FileActionMenu from "../component/modal/fileActionMenu";
import NewFolderModal from "../component/modal/newfoldermodal";
import FolderMembersModal from "../component/modal/folderMembersModal";

export default function Folder() {
  const [items, setItems] = useState([]);
  const [sharedFolders, setSharedFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [folderFiles, setFolderFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [selectedMembersFolder, setSelectedMembersFolder] = useState(null);
  const [folderMembers, setFolderMembers] = useState({});
  const [dragActive, setDragActive] = useState(false);
  const [hoverFolderId, setHoverFolderId] = useState(null);

  const fileInputRef = useRef();
  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  useEffect(() => {
    fetchUserFolders();
    fetchSharedFolders();
  }, [currentUserId]);

  // ============================================================
  // Avatar helpers
  // ============================================================
  const getAvatarColor = (name = "") => {
    const colors = [
      "bg-red-500",
      "bg-orange-500",
      "bg-yellow-500",
      "bg-green-500",
      "bg-teal-500",
      "bg-blue-500",
      "bg-indigo-500",
      "bg-purple-500",
      "bg-pink-500",
    ];

    let hash = 0;

    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }

    const index = Math.abs(hash % colors.length);
    return colors[index];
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
  // AvatarStack component
  // ============================================================
  const AvatarStack = ({ folderId, folderData }) => {
    const members = folderMembers[folderId] || [];
    if (members.length === 0) return null;

    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          setSelectedMembersFolder(folderData);
          setMembersModalOpen(true);
        }}
        className="flex items-center hover:opacity-80 transition mr-6"
        title="View shared members"
      >
        <div className="flex -space-x-2">
          {members.slice(0, 3).map((member, idx) => {
            // ✅ use first_name + last_name from backend
            const fullName = `${member.first_name || ""} ${member.last_name || ""}`.trim() || "U";
            return (
              <div
                key={idx}
                className={`w-7 h-7 rounded-full ${getAvatarColor(fullName)} text-white text-xs font-bold flex items-center justify-center ring-2 ring-white`}
                title={fullName}
              >
                {getInitials(fullName)}
              </div>
            );
          })}
          {members.length > 3 && (
            <div className="w-7 h-7 rounded-full bg-gray-400 text-white text-xs font-bold flex items-center justify-center ring-2 ring-white">
              +{members.length - 3}
            </div>
          )}
        </div>
      </button>
    );
  };

  const fetchUserFolders = async () => {
    if (!currentUserId) return;
    try {
      setLoading(true);
      const response = await DataService.get(`folder/list/${currentUserId}`);
      if (response.data.success) {
        setItems(response.data.folders);
        // fetch members for root folders
        response.data.folders.forEach(f => fetchFolderMembers(f.folder_id));
      }
    } catch (error) {
      console.error("Error fetching folders:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSharedFolders = async () => {
    if (!currentUserId) return;
    try {
      const response = await DataService.get(`share-folder/folders-with-me/${currentUserId}`);
      if (response.data.success && response.data.folders?.length > 0) {
        const mapped = response.data.folders.map(sf => ({
          folder_id: sf.folder_id,
          name: sf.name,
          path: sf.path,
          can_view: sf.can_view,
          can_edit: sf.can_edit,
          shared_by: sf.shared_by,
          is_starred: false,
          isOwner: false,
          shared: true,
          permission: sf.can_edit ? "edit" : "view",
          created_date: new Date(),
          created_time: "",
        }));
        setSharedFolders(mapped);
        // ✅ ADD THIS LINE — fetch members for shared folders too
        mapped.forEach(f => fetchFolderMembers(f.folder_id));
      }
    } catch (error) {
      console.warn("Could not load shared folders:", error.message);
    }
  };

  // ============================================================
  // openFolder — also fetches members for sub-folders
  // ============================================================
  const openFolder = async (folderId) => {
    setCurrentFolderId(folderId);
    setLoadingFiles(true);
    try {
      // Find folder permission from allRootFolders or folderFiles
      const parentFolder = [...items, ...sharedFolders].find(
        f => f.folder_id === folderId
      );
      const folderPermission = parentFolder?.permission ?? "edit";
      const folderIsOwned = parentFolder?.isOwner !== false;

      const [foldersRes, folderFilesRes] = await Promise.all([
        DataService.get(`folder/list/${currentUserId}`),
        DataService.get(`file/folder/${folderId}`),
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
        subFolders.forEach(f => fetchFolderMembers(f.folder_id));
      }

      if (folderFilesRes.data.success) {
        const mappedFiles = folderFilesRes.data.files.map(f => {
          const isFileOwner = f.uploader_id === parseInt(currentUserId);
          const permission = isFileOwner
            ? "edit"
            : folderIsOwned
              ? "edit"
              : folderPermission;   // ← inherits "view" or "edit" from shared folder

          return {
            id: `file_${f.file_id}`,
            file_id: f.file_id,
            name: f.name,
            type: "file",
            mimeType: getFileMimeType(f.name),
            folder_id: folderId,
            starred: false,
            permission,
            isOwner: isFileOwner,
            shared: false,
            createdAt: f.created_date,
          };
        });
        contents = [...contents, ...mappedFiles];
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

  const getFileMimeType = (fileName) => {
    const extension = fileName?.split('.').pop()?.toLowerCase();
    const mimeTypes = {
      'jpg': 'image/jpeg', 'jpeg': 'image/jpeg', 'png': 'image/png',
      'gif': 'image/gif', 'pdf': 'application/pdf',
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

  // ============================================================
  // Actions
  // ============================================================
  const toggleStar = async (folder) => {
    try {
      const endpoint = 'star/folder';
      if (folder.is_starred || folder.starred) {
        await DataService.delete(endpoint, { data: { user_id: currentUserId, folder_id: folder.folder_id } });
      } else {
        await DataService.post(endpoint, { user_id: currentUserId, folder_id: folder.folder_id });
      }
      setItems(prev => prev.map(f =>
        f.folder_id === folder.folder_id ? { ...f, is_starred: !f.is_starred } : f
      ));
      setFolderFiles(prev => prev.map(f =>
        f.folder_id === folder.folder_id ? { ...f, starred: !f.starred } : f
      ));
    } catch { alert("Star update failed"); }
    setActiveMenu(null);
  };

  const handleDownload = async (folder) => {
    try {
      // ✅ Use backend ZIP endpoint
      const response = await DataService.get(`folder/download/${folder.folder_id}`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${folder.name}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch { alert("Download failed"); }
    setActiveMenu(null);
  };

  const handleDelete = async (file) => {
    if (!window.confirm(`Delete "${file.name}"?`)) return;

    try {
      setLoading(true);
      let response;

      if (file.type === "folder") {
        response = await DataService.delete(`folder/delete/${file.folder_id}`);

        // response = await DataService.delete(
        //   `folder/delete/${file.folder_id}/${currentUserId}`
        // );
      } else {
        response = await DataService.delete(
          `files/delete/${file.file_id}/${currentUserId}`
        );
      }

      if (response.data.success) {
        setFiles((prev) => prev.filter((f) => f.id !== file.id));
      }
    } catch (err) {
      console.error(err);
      alert("Failed to delete from server");
    } finally {
      setLoading(false);
    }

    setActiveMenu({ id: null, section: null });
  };

  const handleRename = async (folder) => {
    const newName = prompt("Enter new name:", folder.name);
    if (!newName || newName === folder.name) return;
    try {
      const response = await DataService.put('folder/rename', { folder_id: folder.folder_id, new_name: newName });
      if (response.data.success) {
        setItems(prev => prev.map(f => f.folder_id === folder.folder_id ? { ...f, name: newName } : f));
        setSharedFolders(prev => prev.map(f => f.folder_id === folder.folder_id ? { ...f, name: newName } : f));
        setFolderFiles(prev => prev.map(f => f.folder_id === folder.folder_id ? { ...f, name: newName } : f));
      }
    } catch { alert("Rename failed"); }
    setActiveMenu(null);
  };
  const fileUploadingRef = useRef(false);
  const handleFileUpload = async (e) => {
    const selectedFiles = Array.from(e.target.files);
    for (const file of selectedFiles) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('uploader_id', currentUserId);
        if (currentFolderId) formData.append('folder_id', currentFolderId);
        await DataService.post('file/upload', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } catch (error) {
        alert(`Failed to upload ${file.name}`);
      }
    }
    if (currentFolderId) await openFolder(currentFolderId);
    e.target.value = "";
  };

  const handleCreateFolder = async (folderName) => {
    try {
      const response = await DataService.post('folder/create', {
        name: folderName, owner_id: currentUserId, parent_id: currentFolderId ?? null
      });
      if (response.data.success) {
        const newFolder = {
          folder_id: response.data.folder_id, name: folderName,
          type: "folder", is_starred: false,
          created_date: new Date(), created_time: new Date().toLocaleTimeString(),
        };
        if (currentFolderId === null) {
          setItems(prev => [...prev, newFolder]);
        } else {
          setFolderFiles(prev => [...prev, {
            id: `folder_${response.data.folder_id}`,
            folder_id: response.data.folder_id,
            name: folderName, type: "folder",
            starred: false, permission: "edit", isOwner: true, shared: false, createdAt: new Date(),
          }]);
        }
        setModalOpen(false);
      }
    } catch { alert('Failed to create folder'); }
  };

  const allRootFolders = [
    ...items,
    ...sharedFolders.filter(sf => !items.find(i => i.folder_id === sf.folder_id)),
  ];

  // ================= DRAG & DROP HELPERS =================
  const handleGlobalDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleGlobalDragLeave = (e) => {
    e.preventDefault();
    setDragActive(false);
  };

  const uploadToSpecificFolder = async (files, targetFolderId) => {
    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("uploader_id", currentUserId);
        formData.append("folder_id", targetFolderId);

        await DataService.post("file/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      } catch {
        alert(`Failed to upload ${file.name}`);
      }
    }

    // refresh view if we are inside that folder
    if (currentFolderId === targetFolderId) {
      await openFolder(targetFolderId);
    } else {
      await fetchUserFolders();
    }
  };

  const handleDropOnFolder = async (e, folderId) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setHoverFolderId(null);

    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    await uploadToSpecificFolder(files, folderId);
  };
  // ============================================================
  // Render
  // ============================================================
  return (
    <div
      className={`p-6 min-h-screen relative transition ${dragActive ? "bg-green-100" : "bg-green-50"
        }`}
      onDragOver={handleGlobalDragOver}
      onDragLeave={handleGlobalDragLeave}
    >

      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-gray-800">My Folders</h1>
        <input type="file" multiple ref={fileInputRef} onChange={handleFileUpload} className="hidden" />
        <button onClick={() => setModalOpen(true)}
          className="border border-green-800 text-green-800 px-4 py-2 rounded-lg hover:bg-green-50">
          New Folder
        </button>
      </div>

      {/* Back Button */}
      {currentFolderId !== null && (
        <button onClick={goBack} className="flex items-center gap-2 text-green-700 font-semibold mb-4">
          <ArrowLeft size={18} /> Back
        </button>
      )}

      {/* ===== FOLDER OPEN ===== */}
      {currentFolderId !== null && (
        <div className="mb-6">
          <div className="flex justify-end mb-4 gap-3">
            <button onClick={() => fileInputRef.current.click()}
              className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg">
              Upload File
            </button>
            {/* <button
              onClick={() => {
                const currentFolder = allRootFolders.find(f => f.folder_id === currentFolderId);
                if (currentFolder) {
                  setSelectedFolder({ ...currentFolder, type: "folder", starred: currentFolder.is_starred });
                  setShareModalOpen(true);
                } else {
                  alert("You don't have permission to share this folder");
                }
              }}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
            >
              <Share2 size={18} /> Share Folder
            </button> */}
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
                    onDragOver={(e) => {
                      if (file.type === "folder") {
                        e.preventDefault();
                        setHoverFolderId(file.folder_id);
                      }
                    }}
                    onDragLeave={() => setHoverFolderId(null)}
                    onDrop={(e) => {
                      if (file.type === "folder") {
                        handleDropOnFolder(e, file.folder_id);
                      }
                    }}
                    className={`flex items-center justify-between px-6 py-4 border-b relative transition
    ${hoverFolderId === file.folder_id
                        ? "bg-green-200 ring-2 ring-green-500"
                        : "hover:bg-green-50"
                      }
  `}
                  >
                    <div className="flex items-center gap-3 flex-1 cursor-pointer"
                      onClick={() => file.type === "folder" ? openFolder(file.folder_id) : null}>
                      {getFileIcon(file)}
                      <div>
                        <span className="font-medium text-gray-800">{file.name}</span>
                        {!file.isOwner && file.type === "file" && (
                          <p className="text-xs text-gray-400">Uploaded by another user</p>
                        )}
                      </div>
                    </div>

                    {/* ✅ Avatar Stack for sub-folders inside open folder */}
                    {file.type === "folder" && (
                      <AvatarStack folderId={file.folder_id} folderData={file} />
                    )}

                    <div className="hidden md:flex flex-col text-right mr-8 w-32">
                      <span className="text-sm text-gray-600">
                        {file.createdAt ? new Date(file.createdAt).toLocaleDateString() : ""}
                      </span>
                      <span className="text-xs text-gray-400">
                        {file.createdAt ? new Date(file.createdAt).toLocaleTimeString() : ""}
                      </span>
                    </div>

                    <div className="relative">
                      <button
                        onClick={() => setActiveMenu(isMenuOpen ? null : (file.file_id || file.folder_id))}
                        className="p-2 hover:bg-green-100 rounded-full text-gray-500">
                        <MoreVertical size={18} />
                      </button>
                      {isMenuOpen && (
                        <FileActionMenu
                          file={file}
                          hasEditPermission={hasEditPermission}
                          hasViewPermission={hasViewPermission}
                          onStar={toggleStar}
                          onDownload={handleDownload}
                          onShare={(f) => { setSelectedFolder({ ...f, type: "folder" }); setShareModalOpen(true); setActiveMenu(null); }}
                          onRename={handleRename}
                          onDelete={handleDelete}
                        />
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-6 text-center text-gray-500">This folder is empty.</div>
            )}
          </div>
        </div>
      )}

      {/* ===== ROOT: own + shared folders ===== */}
      {currentFolderId === null && (
        <div className="bg-white rounded-xl shadow">
          {loading ? (
            <div className="p-10 flex justify-center items-center gap-2 text-green-700">
              <Loader2 className="animate-spin" /> Loading folders...
            </div>
          ) : allRootFolders.length > 0 ? (
            allRootFolders.map((item) => {
              const dateStr = item.created_date ? new Date(item.created_date).toLocaleDateString() : "";
              const timeStr = item.created_time || "";
              const isMenuOpen = activeMenu === item.folder_id;
              const isShared = item.shared === true && item.isOwner === false;

              return (
                <div
                  key={item.folder_id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setHoverFolderId(item.folder_id);
                  }}
                  onDragLeave={() => setHoverFolderId(null)}
                  onDrop={(e) => handleDropOnFolder(e, item.folder_id)}
                  className={`flex items-center justify-between px-6 py-4 border-b relative transition
    ${hoverFolderId === item.folder_id ? "bg-green-200 ring-2 ring-green-500" : "hover:bg-green-50"}
  `}
                >

                  {/* Name + Icon */}
                  <div className="flex items-center gap-3 flex-1 cursor-pointer" onClick={() => openFolder(item.folder_id)}>
                    <FolderIcon className="text-green-600" size={22} />
                    <div>
                      <span className="font-medium text-gray-800">{item.name}</span>
                      {isShared && (
                        <p className="text-xs text-gray-500">
                          Shared by {item.shared_by} • {item.can_edit ? "Can Edit" : "Can View"}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* ✅ Avatar Stack for root folders */}
                  <AvatarStack folderId={item.folder_id} folderData={item} />

                  {/* Date */}
                  <div className="hidden md:flex flex-col text-right mr-8 w-32">
                    <span className="text-sm text-gray-600">{dateStr}</span>
                    <span className="text-xs text-gray-400">{timeStr}</span>
                  </div>

                  {/* 3-dot Menu */}
                  <div className="relative">
                    <button onClick={() => setActiveMenu(isMenuOpen ? null : item.folder_id)}
                      className="p-2 hover:bg-green-100 rounded-full text-gray-500">
                      <MoreVertical size={18} />
                    </button>
                    {isMenuOpen && (
                      <FileActionMenu
                        file={{ ...item, type: "folder", starred: item.is_starred }}
                        hasEditPermission={item.isOwner !== false || item.can_edit}
                        hasViewPermission={true}
                        onStar={toggleStar}
                        onDownload={handleDownload}
                        onShare={(folder) => {
                          setSelectedFolder({ ...folder, type: "folder" });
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

      {/* Modals */}
      <NewFolderModal isOpen={modalOpen} onClose={() => setModalOpen(false)} onCreate={handleCreateFolder} />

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

      <FolderMembersModal
        isOpen={membersModalOpen}
        onClose={() => { setMembersModalOpen(false); setSelectedMembersFolder(null); }}
        folder={selectedMembersFolder}
      />

    </div>
  );
}