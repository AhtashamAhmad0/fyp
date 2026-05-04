import { useRef, useState, useEffect, useCallback } from "react";
import NewFolderModal from "../component/modal/newfoldermodal";
import FileActionMenu from "../component/modal/fileActionMenu";
import ShareModal from "../component/modal/shareModal";
import FolderMembersModal from "../component/modal/folderMembersModal";
import MoveModal from "../component/modal/moveModal";
import RenameModal from "../component/modal/renamemodal";           // ✅ NEW
import DeleteConfirmModal from "../component/modal/deleteconfirmmodal"; // ✅ NEW
import UploadProgressBar from "../component/uploadprogressbar";       // ✅ NEW
import Breadcrumb from "../component/breadcrumb";                     // ✅ NEW
import SortFilterBar from "../component/sortfilterbar";               // ✅ NEW
import FileDetailsPanel from "../component/filedetailspanel ";         // ✅ NEW
import GridView from "../component/modal/gridView";
import {
  Folder, FileText, Share2, FileImage, File, X,
  MoreVertical, LayoutGrid, List, Info,
} from "lucide-react";
import DataService from "../service/axios";
import {
  getFileMimeType, getAvatarColor, getInitials,
} from "../utils/filehelpers"; // ✅ shared utils — no more duplication

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
const applySort = (arr, sortBy, sortDir) => {
  return [...arr].sort((a, b) => {
    let valA, valB;
    if (sortBy === "name") { valA = a.name?.toLowerCase(); valB = b.name?.toLowerCase(); }
    else if (sortBy === "date") { valA = new Date(a.createdAt); valB = new Date(b.createdAt); }
    else if (sortBy === "type") { valA = a.type; valB = b.type; }
    else { return 0; }
    if (valA < valB) return sortDir === "asc" ? -1 : 1;
    if (valA > valB) return sortDir === "asc" ? 1 : -1;
    return 0;
  });
};

const applyFilter = (arr, filterType) => {
  if (filterType === "all") return arr;
  if (filterType === "folder") return arr.filter((f) => f.type === "folder");
  if (filterType === "file") return arr.filter((f) => f.type === "file");
  if (filterType === "image") return arr.filter((f) => f.mimeType?.includes("image"));
  if (filterType === "pdf") return arr.filter((f) => f.mimeType?.includes("pdf"));
  return arr;
};

// ─────────────────────────────────────────────────────────────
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
  const [dragActive, setDragActive] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);  // ✅ FIX: prevents flicker
  const [viewMode, setViewMode] = useState("list");
  const [folderContents, setFolderContents] = useState({});
  const [folderHistory, setFolderHistory] = useState([]);
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [moveTarget, setMoveTarget] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());

  // ✅ NEW states
  const [renameModal, setRenameModal] = useState({ open: false, item: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, item: null });
  const [uploads, setUploads] = useState([]);           // progress tracking
  const [detailsFile, setDetailsFile] = useState(null); // file details panel
  const [sortBy, setSortBy] = useState("date");
  const [sortDir, setSortDir] = useState("desc");
  const [filterType, setFilterType] = useState("all");

  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  const fileInputRef = useRef();
  const folderInputRef = useRef();
  const folderFileInputRef = useRef();

  useEffect(() => {
    if (!currentUserId) return;
    fetchFiles();
    fetchStarredFiles();
  }, [currentUserId]);

  // ✅ FIX: checkForSharedItem runs AFTER files are loaded
  const checkForSharedItem = useCallback((loadedFiles) => {
    const sharedItem = localStorage.getItem("selectedSharedItem");
    if (!sharedItem) return;
    try {
      const item = JSON.parse(sharedItem);
      const exists = loadedFiles.find((f) => f.file_id === item.file_id);
      if (!exists) {
        setFiles((prev) => [
          ...prev,
          {
            id: item.id, file_id: item.file_id, name: item.name,
            type: item.type, mimeType: getFileMimeType(item.name),
            parentId: null, starred: false, shared: true,
            createdAt: new Date(), permission: item.permission,
            isOwner: false, sharedBy: item.sharedBy, shareId: item.shareId,
          },
        ]);
      }
      localStorage.removeItem("selectedSharedItem");
    } catch (error) {
      console.error("Error parsing shared item:", error);
    }
  }, []);

  // ─── fetchFiles ───────────────────────────────────────────
  const fetchFiles = async () => {
    try {
      setLoading(true);

      const [foldersRes, recentFilesRes, recentFoldersRes] = await Promise.all([
        DataService.get(`folder/list/${currentUserId}`),
        DataService.get(`files/recent/${currentUserId}`),
        DataService.get(`folder/recent/${currentUserId}`),
      ]);

      let allItems = [];

      if (foldersRes.data.success) {
        const folders = foldersRes.data.folders.map((f) => ({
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
        folders.forEach((f) => fetchFolderMembers(f.folder_id));
      }

      if (recentFilesRes.data.success) {
        const recentFiles = recentFilesRes.data.files.map((apiFile) => ({
          id: `file_${apiFile.file_id}`,
          file_id: apiFile.file_id,
          name: apiFile.name,
          type: "file",
          mimeType: getFileMimeType(apiFile.name),
          parentId: null,
          starred: false,
          shared: false,
          createdAt: apiFile.created_date || new Date(),
          apiPath: apiFile.path,
          permission: "edit",
          isOwner: true,
          size: apiFile.size,
        }));
        const newFiles = recentFiles.filter(
          (rf) => !allItems.find((a) => a.file_id === rf.file_id)
        );
        allItems = [...allItems, ...newFiles];
      }

      if (recentFoldersRes.data.success) {
        recentFoldersRes.data.folders.forEach((rf) => {
          const existingIndex = allItems.findIndex(
            (a) => a.type === "folder" && a.folder_id === rf.folder_id
          );
          if (existingIndex !== -1) {
            allItems[existingIndex] = { ...allItems[existingIndex], parentId: null };
          } else {
            allItems.push({
              id: `folder_${rf.folder_id}`,
              folder_id: rf.folder_id,
              name: rf.name,
              type: "folder",
              parentId: null,
              starred: false,
              shared: false,
              createdAt: new Date(),
              isOwner: true,
              permission: "edit",
            });
          }
        });
        recentFoldersRes.data.folders.forEach((f) => fetchFolderMembers(f.folder_id));
      }

      // Shared FILES
      try {
        const sharedRes = await DataService.get(`share/shared-with-me/${currentUserId}`);
        if (sharedRes.data.success && sharedRes.data.files?.length > 0) {
          const sharedFiles = sharedRes.data.files
            .filter((sf) => !allItems.find((a) => a.file_id === sf.file_id))
            .map((sf) => ({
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
              size: sf.size,
            }));
          allItems = [...allItems, ...sharedFiles];
        }
      } catch (e) {
        console.warn("Could not load shared files:", e.message);
      }

      // Shared FOLDERS
      try {
        const sharedFolderRes = await DataService.get(
          `share-folder/shared-with/${currentUserId}`
        );
        if (sharedFolderRes.data.success && sharedFolderRes.data.folders?.length > 0) {
          const sharedFolders = sharedFolderRes.data.folders
            .filter((sf) => !allItems.find((a) => a.folder_id === sf.folder_id))
            .map((sf) => ({
              id: `folder_${sf.folder_id}`,
              folder_id: sf.folder_id,
              name: sf.name,
              type: "folder",
              parentId: sf.parent_id,
              starred: false,
              shared: true,
              createdAt: sf.created_at,
              permission: sf.can_edit ? "edit" : "view",
              isOwner: false,
              sharedBy: sf.shared_by,
            }));
          allItems = [...allItems, ...sharedFolders];
          sharedFolders.forEach((f) => fetchFolderMembers(f.folder_id));
        }
      } catch (e) {
        console.warn("Could not load shared folders:", e.message);
      }

      setFiles(allItems);
      checkForSharedItem(allItems); // ✅ FIX: pass freshly loaded items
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
        const starredIds = response.data.files.map((f) => f.file_id);
        setStarredFileIds(starredIds);
        setFiles((prev) =>
          prev.map((file) => ({ ...file, starred: starredIds.includes(file.file_id) }))
        );
      }
    } catch (error) {
      console.error("Error fetching starred files:", error);
    }
  };

  const fetchFolderMembers = async (folderId) => {
    if (folderMembers[folderId]) return;
    try {
      const res = await DataService.get(`share-folder/members/${folderId}`);
      if (res.data.success) {
        setFolderMembers((prev) => ({ ...prev, [folderId]: res.data.members }));
      }
    } catch (e) { /* silently fail */ }
  };

  // ─── Upload with progress ──────────────────────────────────
  const addUpload = (id, name) =>
    setUploads((prev) => [...prev, { id, name, progress: 0, status: "uploading" }]);
  const updateUpload = (id, patch) =>
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  const dismissUpload = (id) =>
    setUploads((prev) => prev.filter((u) => u.id !== id));
  // Auto-dismiss "done" uploads after 3 s
  useEffect(() => {
    const doneIds = uploads.filter((u) => u.status === "done").map((u) => u.id);
    if (doneIds.length === 0) return;
    const t = setTimeout(() => {
      setUploads((prev) => prev.filter((u) => !doneIds.includes(u.id)));
    }, 3000);
    return () => clearTimeout(t);
  }, [uploads]);

  const handleUploadClick = () => fileInputRef.current.click();
  const handleFolderUploadClick = () => folderInputRef.current.click();
  const handleFolderFileUploadClick = () => folderFileInputRef.current.click();

  const fileUploadingRef = useRef(false);
  const handleFileUpload = async (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length === 0) return;
    if (fileUploadingRef.current) return;
    fileUploadingRef.current = true;

    for (const file of selectedFiles) {
      const uploadId = `${Date.now()}_${file.name}`;
      addUpload(uploadId, file.name);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("uploader_id", currentUserId);
        if (currentFolderId) {
          const rawFolderId = currentFolderId.toString().replace("folder_", "");
          formData.append("folder_id", rawFolderId);
        }
        await DataService.post("file/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (evt) => {
            const pct = Math.round((evt.loaded / evt.total) * 100);
            updateUpload(uploadId, { progress: pct });
          },
        });
        updateUpload(uploadId, { status: "done", progress: 100 });
      } catch {
        updateUpload(uploadId, { status: "error", errorMsg: `Failed to upload ${file.name}` });
      }
    }

    if (currentFolderId) {
      invalidateFolderCache(currentFolderId);
      await openFolder(currentFolderId);
    } else {
      await fetchFiles();
    }
    if (e.target?.value !== undefined) e.target.value = "";
    fileUploadingRef.current = false;
  };

  const uploadingRef = useRef(false);
  const handleFolderUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;
    if (uploadingRef.current) return;
    uploadingRef.current = true;

    const rootFolderName = files[0].webkitRelativePath.split("/")[0];
    const uploadId = `folder_${Date.now()}`;
    addUpload(uploadId, rootFolderName);

    try {
      const formData = new FormData();
      formData.append("owner_id", currentUserId);
      formData.append("folder_name", rootFolderName);
      if (currentFolderId) {
        const rawFolderId = currentFolderId.toString().replace("folder_", "");
        formData.append("parent_id", rawFolderId);
      }
      files.forEach((file, index) => {
        formData.append("files", file);
        formData.append(`relative_path_${index}`, file.webkitRelativePath);
      });

      await DataService.post("folder/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: (evt) => {
          const pct = Math.round((evt.loaded / evt.total) * 100);
          updateUpload(uploadId, { progress: pct });
        },
      });
      updateUpload(uploadId, { status: "done", progress: 100 });

      if (currentFolderId) {
        invalidateFolderCache(currentFolderId);
        await openFolder(currentFolderId);
      } else {
        await fetchFiles();
      }
    } catch {
      updateUpload(uploadId, { status: "error", errorMsg: "Folder upload failed" });
    } finally {
      if (e.target?.value !== undefined) e.target.value = "";
      uploadingRef.current = false;
    }
  };

  // ─── Folder navigation ────────────────────────────────────
  const invalidateFolderCache = (id) => {
    setFolderContents((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  const openFolder = async (id) => {
    setFolderHistory((prev) => [...prev, currentFolderId]);
    setCurrentFolderId(id);
    if (folderContents[id]) return;

    try {
      const parentFolder = files.find((f) => f.folder_id === id);
      const folderPermission = parentFolder?.permission ?? "edit";
      const folderIsOwned = parentFolder?.isOwner !== false;

      const [foldersRes, folderFilesRes] = await Promise.all([
        DataService.get(`folder/subfolders/${id}`),
        DataService.get(`files/folder/${id}`),
      ]);

      let contents = [];

      if (foldersRes.data.success) {
        const subFolders = foldersRes.data.folders.map((f) => ({
          id: `folder_${f.folder_id}`,
          folder_id: f.folder_id,
          name: f.name,
          type: "folder",
          parentId: id,
          starred: false,
          shared: false,
          createdAt: f.created_date,
          isOwner: f.owner_id === parseInt(currentUserId),
          permission: f.owner_id === parseInt(currentUserId) ? "edit" : folderPermission,
        }));
        contents = [...contents, ...subFolders];
        subFolders.forEach((f) => fetchFolderMembers(f.folder_id));
      }

      if (folderFilesRes.data.success) {
        const folderFiles = folderFilesRes.data.files.map((apiFile) => {
          const isFileOwner = apiFile.uploader_id === parseInt(currentUserId);
          const permission = isFileOwner
            ? "edit"
            : folderIsOwned
            ? "edit"
            : folderPermission;
          return {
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
            permission,
            isOwner: isFileOwner,
            size: apiFile.size,
          };
        });
        contents = [...contents, ...folderFiles];
      }

      setFolderContents((prev) => ({ ...prev, [id]: contents }));
    } catch (error) {
      console.error("Error opening folder:", error);
    }
  };

  // ✅ FIX: navigate to any point in history, not just one level back
  const navigateTo = (id) => {
    if (id === null) {
      setFolderHistory([]);
      setCurrentFolderId(null);
      return;
    }
    const idx = folderHistory.findIndex((h) => h === id);
    if (idx !== -1) {
      setFolderHistory((prev) => prev.slice(0, idx));
      setCurrentFolderId(id);
    }
  };

  const goBack = () => {
    const prev = [...folderHistory];
    const last = prev.pop();
    setFolderHistory(prev);
    setCurrentFolderId(last ?? null);
  };

  // ─── Folder Create ────────────────────────────────────────
  const handleCreateFolder = async (folderName) => {
    try {
      setLoading(true);
      const response = await DataService.post("folder/create", {
        name: folderName,
        owner_id: currentUserId,
        parent_id: currentFolderId,
      });
      if (response.data.success) {
        const newFolder = {
          id: response.data.folder_id,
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
        if (currentFolderId) {
          setFolderContents((prev) => ({
            ...prev,
            [currentFolderId]: [...(prev[currentFolderId] || []), newFolder],
          }));
        } else {
          setFiles((prev) => [...prev, newFolder]);
        }
        setModalOpen(false);
      }
    } catch {
      alert("Failed to create folder on server");
    } finally {
      setLoading(false);
    }
  };

  // ─── Preview ──────────────────────────────────────────────
  const handleOpenFile = async (file) => {
    // ✅ FIX: revoke old URL before creating new one
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setActiveFile(file);
    setPreviewUrl(null);
    if (file.file) { setPreviewUrl(URL.createObjectURL(file.file)); return; }
    if (file.file_id) {
      try {
        const response = await DataService.get(`files/download/${file.file_id}`, {
          responseType: "blob",
        });
        const mimeType = file.mimeType || response.data.type || "application/octet-stream";
        const blob = new Blob([response.data], { type: mimeType });
        setPreviewUrl(URL.createObjectURL(blob));
      } catch {
        console.error("Error previewing file");
      }
    }
  };

  const closePreview = () => {
    // ✅ FIX: always revoke on close to avoid memory leak
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setActiveFile(null);
    setPreviewUrl(null);
  };

  // ─── Actions ──────────────────────────────────────────────
  const toggleStar = async (file) => {
    try {
      const isStarred = file.starred;
      if (file.type === "folder") {
        await DataService.post("folder/star/toggle", {
          folder_id: file.folder_id,
          user_id: parseInt(currentUserId),
        });
      } else {
        if (isStarred) {
          await DataService.delete("star/file", {
            data: { user_id: parseInt(currentUserId), file_id: file.file_id },
          });
        } else {
          await DataService.post("star/file", {
            user_id: parseInt(currentUserId),
            file_id: file.file_id,
          });
        }
      }
      // Update in both main files and folder cache
      setFiles((prev) =>
        prev.map((f) => (f.id === file.id ? { ...f, starred: !isStarred } : f))
      );
      setFolderContents((prev) => {
        const updated = { ...prev };
        Object.keys(updated).forEach((k) => {
          updated[k] = updated[k].map((f) =>
            f.id === file.id ? { ...f, starred: !isStarred } : f
          );
        });
        return updated;
      });
    } catch {
      alert("Failed to update star status");
    }
    setActiveMenu({ id: null, section: null });
  };

  const toggleShare = (file) => {
    setSelectedFile(file);
    setShareModalOpen(true);
    setActiveMenu({ id: null, section: null });
  };

  // ✅ FIX: use modal instead of prompt()
  const handleRename = (file) => {
    setRenameModal({ open: true, item: file });
    setActiveMenu({ id: null, section: null });
  };

  const confirmRename = async (newName) => {
    const file = renameModal.item;
    try {
      const endpoint = file.type === "folder" ? "folder/rename" : "files/rename";
      const payload =
        file.type === "folder"
          ? { folder_id: file.folder_id, new_name: newName, user_id: parseInt(currentUserId) }
          : { file_id: file.file_id, new_name: newName, user_id: parseInt(currentUserId) };
      const response = await DataService.put(endpoint, payload);
      if (response.data.success) {
        setFiles((prev) =>
          prev.map((f) => (f.id === file.id ? { ...f, name: newName } : f))
        );
        setFolderContents((prev) => {
          const updated = { ...prev };
          Object.keys(updated).forEach((k) => {
            updated[k] = updated[k].map((f) =>
              f.id === file.id ? { ...f, name: newName } : f
            );
          });
          return updated;
        });
      }
    } catch {
      alert("Rename failed");
    }
  };

  // ✅ FIX: use modal instead of window.confirm()
  const handleDelete = (file) => {
    setDeleteModal({ open: true, item: file });
    setActiveMenu({ id: null, section: null });
  };

  const confirmDelete = async () => {
    const file = deleteModal.item;
    try {
      setLoading(true);
      let response;
      if (file.type === "folder") {
        response = await DataService.delete(`folder/delete/${file.folder_id}`);
      } else {
        response = await DataService.delete(
          `files/delete/${file.file_id}?user_id=${currentUserId}`
        );
      }
      if (response.data.success) {
        setFiles((prev) => prev.filter((f) => f.id !== file.id));
        // Also remove from folder cache
        setFolderContents((prev) => {
          const updated = { ...prev };
          Object.keys(updated).forEach((k) => {
            updated[k] = updated[k].filter((f) => f.id !== file.id);
          });
          return updated;
        });
      }
    } catch {
      alert("Failed to delete from server");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmMove = async (destinationFolderId) => {
    if (!moveTarget) return;
    if (moveTarget.parentId === destinationFolderId) {
      alert("Already in this folder");
      return;
    }
    try {
      setLoading(true);
      let response;
      if (moveTarget.type === "folder") {
        response = await DataService.put("folder/move", {
          folder_id: moveTarget.folder_id,
          new_parent_id: destinationFolderId,
          user_id: parseInt(currentUserId),
        });
      } else {
        response = await DataService.put("files/move", {
          file_id: moveTarget.file_id,
          new_folder_id: destinationFolderId,
          user_id: parseInt(currentUserId),
        });
      }
      if (response.data.success) {
        setFiles((prev) =>
          prev.map((f) =>
            f.id === moveTarget.id ? { ...f, parentId: destinationFolderId } : f
          )
        );
        setFolderContents((prev) => {
          const updated = {};
          Object.keys(prev).forEach((folderId) => {
            updated[folderId] = prev[folderId].filter((f) => f.id !== moveTarget.id);
          });
          if (updated[destinationFolderId]) {
            updated[destinationFolderId] = [
              ...updated[destinationFolderId],
              { ...moveTarget, parentId: destinationFolderId },
            ];
          }
          return updated;
        });
        setMoveModalOpen(false);
        setMoveTarget(null);
      }
    } catch {
      alert("Move failed");
    } finally {
      setLoading(false);
    }
  };

  const handleMove = (file) => {
    setMoveTarget(file);
    setMoveModalOpen(true);
    setActiveMenu({ id: null, section: null });
  };

  const handleDownload = async (file) => {
    try {
      setLoading(true);
      if (file.type === "folder") {
        const response = await DataService.get(`folder/download/${file.folder_id}`, {
          responseType: "blob",
        });
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const a = document.createElement("a");
        a.href = url;
        a.download = `${file.name}.zip`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        return;
      }
      const response = await DataService.get(`files/download/${file.file_id}`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      alert("Failed to download item");
    } finally {
      setLoading(false);
      setActiveMenu({ id: null, section: null });
    }
  };

  // ─── Grid open handler ────────────────────────────────────
  const handleOpenItem = (file) => {
    if (file.type === "folder") openFolder(file.folder_id);
    else handleOpenFile(file);
  };

  // ─── Filtering & sorting ──────────────────────────────────
  const filterFiles = (arr) =>
    applySort(
      applyFilter(
        arr.filter((f) => f.name.toLowerCase().includes(searchTerm.toLowerCase())),
        filterType
      ),
      sortBy,
      sortDir
    );

  // ✅ FIX: deduplicate allFiles so bulk actions don't double-process
  const recentFiles = filterFiles(files.filter((f) => f.parentId === null));
  const starredFiles = filterFiles(files.filter((f) => f.starred));
  // ✅ FIX: was mistakenly showing starredFiles in Shared grid
  const sharedFiles = filterFiles(
    files.filter((f) => f.shared === true && f.isOwner === false)
  );
  const folderFiles = filterFiles(
    currentFolderId !== null ? folderContents[currentFolderId] || [] : []
  );

  // Deduplicated set for bulk actions
  const allFilesMap = new Map();
  [...recentFiles, ...starredFiles, ...sharedFiles, ...folderFiles].forEach((f) =>
    allFilesMap.set(f.id, f)
  );
  const allFiles = [...allFilesMap.values()];

  // ─── Icons ────────────────────────────────────────────────
  const getFileIcon = (file) => {
    if (file.type === "folder") return <Folder className="text-green-600" size={22} />;
    if (file.mimeType?.includes("image")) return <FileImage className="text-green-500" size={22} />;
    if (file.mimeType?.includes("pdf")) return <FileText className="text-red-500" size={22} />;
    return <File className="text-gray-500" size={22} />;
  };

  // ─── Drag & Drop ──────────────────────────────────────────
  // ✅ FIX: use counter to prevent flicker when cursor moves over children
  const handleDragEnter = (e) => {
    e.preventDefault();
    setDragCounter((c) => c + 1);
    setDragActive(true);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragCounter((c) => {
      const next = c - 1;
      if (next <= 0) setDragActive(false);
      return next;
    });
  };
  const handleDragOver = (e) => { e.preventDefault(); };

  const handleDrop = async (e) => {
    e.preventDefault();
    setDragActive(false);
    setDragCounter(0);

    const items = e.dataTransfer.items;
    if (!items) return;

    let plainFiles = [];
    let folderFilesList = [];

    for (let i = 0; i < items.length; i++) {
      const entry = items[i].webkitGetAsEntry();
      if (!entry) continue;
      if (entry.isFile) {
        const file = items[i].getAsFile();
        if (file) plainFiles.push(file);
      }
      if (entry.isDirectory) {
        await readFolder(entry, folderFilesList);
      }
    }

    if (folderFilesList.length > 0) {
      handleFolderUpload({ target: { files: folderFilesList, value: "" } });
    }
    if (plainFiles.length > 0) {
      handleFileUpload({ target: { files: plainFiles, value: "" } });
    }
  };

  const readFolder = async (entry, fileList, path = "") => {
    const reader = entry.createReader();
    const readEntries = () =>
      new Promise((resolve) => reader.readEntries(resolve));
    const entries = await readEntries();
    for (const ent of entries) {
      if (ent.isFile) {
        await new Promise((resolve) => {
          ent.file((file) => {
            Object.defineProperty(file, "webkitRelativePath", {
              value: path + file.name,
            });
            fileList.push(file);
            resolve();
          });
        });
      } else if (ent.isDirectory) {
        await readFolder(ent, fileList, path + ent.name + "/");
      }
    }
  };

  // ─── Bulk select ──────────────────────────────────────────
  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const updated = new Set(prev);
      if (updated.has(id)) updated.delete(id);
      else updated.add(id);
      return updated;
    });
  };
  const clearSelection = () => setSelectedIds(new Set());

  const deleteSelected = async () => {
    for (const id of selectedIds) {
      const file = allFiles.find((f) => f.id === id);
      if (file) await confirmDelete(file);
    }
    clearSelection();
  };

  const downloadSelected = async () => {
    for (const id of selectedIds) {
      const file = allFiles.find((f) => f.id === id);
      if (file) await handleDownload(file);
    }
    clearSelection();
  };

  const starSelected = async () => {
    for (const id of selectedIds) {
      const file = allFiles.find((f) => f.id === id);
      if (file) await toggleStar(file);
    }
    clearSelection();
  };

  // ─── AvatarStack ──────────────────────────────────────────
  const AvatarStack = ({ folderId }) => {
    const members = folderMembers[folderId] || [];
    if (members.length === 0) return null;
    return (
      <button
        onClick={(e) => {
          e.stopPropagation();
          const folder = files.find((f) => f.folder_id === folderId);
          setSelectedMembersFolder(folder);
          setMembersModalOpen(true);
        }}
        className="flex items-center hover:opacity-80 transition mr-6"
        title="View shared members"
      >
        <div className="flex -space-x-2">
          {members.slice(0, 3).map((member, idx) => {
            const fullName =
              `${member.first_name || ""} ${member.last_name || ""}`.trim() || "U";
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

  // ─── FileRow ──────────────────────────────────────────────
  const FileRow = ({ file, section }) => {
    const isOpen = activeMenu.id === file.id && activeMenu.section === section;
    const hasEditPermission = file.permission === "edit" || file.isOwner;
    const hasViewPermission = file.permission === "view" || hasEditPermission;

    return (
      <div className="flex items-center justify-between px-6 py-4 border-b hover:bg-green-50 relative">
        <input
          type="checkbox"
          checked={selectedIds.has(file.id)}
          onChange={() => toggleSelect(file.id)}
          onClick={(e) => e.stopPropagation()}
          className="mr-4 w-4 h-4"
        />

        <div
          className="flex items-center gap-3 cursor-pointer flex-1"
          onClick={() =>
            file.type === "folder" ? openFolder(file.folder_id) : handleOpenFile(file)
          }
        >
          {getFileIcon(file)}
          <div>
            <span className="font-medium text-gray-800 hover:text-green-700">
              {file.name}
            </span>
            {file.shared && !file.isOwner && (
              <p className="text-xs text-gray-500">
                Shared by {file.sharedBy} •{" "}
                {file.permission === "edit" ? "Can Edit" : "Can View"}
              </p>
            )}
          </div>
        </div>

        {file.type === "folder" && <AvatarStack folderId={file.folder_id} />}

        <div className="hidden md:flex flex-col text-right mr-8 w-32 shrink-0">
          <span className="text-sm text-gray-600">
            {file.createdAt ? new Date(file.createdAt).toLocaleDateString() : ""}
          </span>
          <span className="text-xs text-gray-400">
            {file.createdAt ? new Date(file.createdAt).toLocaleTimeString() : ""}
          </span>
        </div>

        {/* ✅ NEW: info button to open details panel */}
        <button
          onClick={(e) => { e.stopPropagation(); setDetailsFile(file); }}
          className="p-2 hover:bg-green-100 rounded-full text-gray-400 mr-1"
          title="Details"
        >
          <Info size={16} />
        </button>

        <div className="relative">
          <button
            onClick={() =>
              setActiveMenu(
                isOpen ? { id: null, section: null } : { id: file.id, section }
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
              onMove={handleMove}
            />
          )}
        </div>
      </div>
    );
  };

  // ─── Empty state ─────────────────────────────────────────
  const EmptyState = ({ message }) => (
    <div className="flex flex-col items-center justify-center py-14 text-gray-400">
      <Folder size={48} className="text-gray-200 mb-3" />
      <p className="text-sm">{message}</p>
    </div>
  );

  // ─── Render ───────────────────────────────────────────────
  return (
    <div
      className={`min-h-screen overflow-auto transition-all ${
        dragActive ? "bg-green-100 ring-4 ring-green-400" : "bg-green-50"
      }`}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="bg-white border-b px-6 py-4 flex justify-between items-center flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search files..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-green-100 px-4 py-2 rounded-lg w-full sm:w-1/3 focus:ring-2 focus:ring-green-900 outline-none"
        />

        <div className="flex gap-3 flex-wrap">
          <button
            onClick={handleUploadClick}
            className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            Upload File
          </button>
          <button
            onClick={handleFolderUploadClick}
            className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
          >
            Upload Folder
          </button>
          <button
            onClick={() => setModalOpen(true)}
            className="border border-green-800 text-green-800 px-4 py-2 rounded-lg hover:bg-green-50"
          >
            New Folder
          </button>
          <button
            onClick={() => setViewMode(viewMode === "list" ? "grid" : "list")}
            className="px-3 py-2 rounded border border-green-800 text-green-800"
          >
            {viewMode === "list" ? <LayoutGrid size={18} /> : <List size={18} />}
          </button>
        </div>
      </header>

      <input
        type="file"
        multiple
        ref={fileInputRef}
        onChange={handleFileUpload}
        className="hidden"
        accept="*/*"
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

      {/* ✅ FIX: Bulk action bar moved OUTSIDE header as a fixed overlay at bottom */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-white border border-gray-200 rounded-2xl px-6 py-3 shadow-xl flex items-center gap-4">
          <p className="font-semibold text-sm text-gray-700">
            {selectedIds.size} selected
          </p>
          <button
            onClick={starSelected}
            className="px-4 py-2 bg-yellow-50 text-yellow-700 rounded-lg text-sm font-semibold hover:bg-yellow-100"
          >
            ⭐ Star
          </button>
          <button
            onClick={downloadSelected}
            className="px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-semibold hover:bg-blue-100"
          >
            ⬇ Download
          </button>
          <button
            onClick={() => {
              // trigger delete modal for each — queue them
              const ids = [...selectedIds];
              const files = ids.map((id) => allFiles.find((f) => f.id === id)).filter(Boolean);
              if (files.length === 0) return;
              // delete all without individual confirms for bulk
              (async () => {
                for (const file of files) {
                  try {
                    setLoading(true);
                    if (file.type === "folder") {
                      await DataService.delete(`folder/delete/${file.folder_id}`);
                    } else {
                      await DataService.delete(`files/delete/${file.file_id}?user_id=${currentUserId}`);
                    }
                    setFiles((prev) => prev.filter((f) => f.id !== file.id));
                  } catch { /* continue */ }
                }
                setLoading(false);
                clearSelection();
              })();
            }}
            className="px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-semibold hover:bg-red-100"
          >
            🗑 Delete
          </button>
          <button
            onClick={clearSelection}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200"
          >
            ✕ Clear
          </button>
        </div>
      )}

      {/* Drag overlay */}
      {dragActive && (
        <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 pointer-events-none">
          <div className="bg-white px-10 py-6 rounded-xl shadow-2xl text-green-800 text-xl font-semibold">
            Drop files or folders to upload
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto">
        {/* Breadcrumb */}
        {currentFolderId !== null && (
          <div className="mt-4 px-2">
            <Breadcrumb
              history={folderHistory}
              files={files}
              currentId={currentFolderId}
              onNavigate={navigateTo}
            />
          </div>
        )}

        {/* ✅ NEW: Sort/Filter bar */}
        <div className="mt-4 px-2">
          <SortFilterBar
            sortBy={sortBy}
            sortDir={sortDir}
            filterType={filterType}
            onSortChange={({ sortBy: sb, sortDir: sd }) => { setSortBy(sb); setSortDir(sd); }}
            onFilterChange={setFilterType}
          />
        </div>

        {/* ── FOLDER OPEN ──────────────────────────────────── */}
        {currentFolderId !== null && (
          <div className="mt-6">
            <div className="flex justify-end mb-4 gap-3">
              <button
                onClick={handleFolderFileUploadClick}
                className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
              >
                Upload File
              </button>
              {/* ✅ NEW: folder upload inside open folder */}
              <button
                onClick={handleFolderUploadClick}
                className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
              >
                Upload Folder
              </button>
            </div>
            <section className="bg-white rounded-xl shadow">
              {folderFiles.length > 0 ? (
                folderFiles.map((file) => (
                  <FileRow key={file.id} file={file} section="folder" />
                ))
              ) : (
                <EmptyState message="No files or folders in this folder yet." />
              )}
            </section>
          </div>
        )}

        {/* ── ROOT VIEW ────────────────────────────────────── */}
        {currentFolderId === null && (
          <>
            <section className="mt-6 bg-white rounded-xl shadow">
              <h2 className="px-6 py-4 font-bold bg-green-100 border-b">Recent</h2>
              {recentFiles.length > 0 ? (
                viewMode === "list" ? (
                  recentFiles.map((file) => (
                    <FileRow key={file.id} file={file} section="recent" />
                  ))
                ) : (
                  <GridView
                    files={recentFiles}
                    onOpen={handleOpenItem}
                    activeMenu={activeMenu}
                    setActiveMenu={setActiveMenu}
                    onStar={toggleStar}
                    onDownload={handleDownload}
                    onShare={toggleShare}
                    onRename={handleRename}
                    onMove={handleMove}
                    onDelete={handleDelete}
                    selectedIds={selectedIds}
                    toggleSelect={toggleSelect}
                  />
                )
              ) : (
                <EmptyState message={loading ? "Loading…" : "No recent files found."} />
              )}
            </section>

            <section className="mt-8 bg-white rounded-xl shadow">
              <h2 className="px-6 py-4 font-bold bg-green-100 border-b">Starred</h2>
              {starredFiles.length > 0 ? (
                viewMode === "list" ? (
                  starredFiles.map((file) => (
                    <FileRow key={file.id} file={file} section="starred" />
                  ))
                ) : (
                  <GridView
                    files={starredFiles}
                    onOpen={handleOpenItem}
                    activeMenu={activeMenu}
                    setActiveMenu={setActiveMenu}
                    onStar={toggleStar}
                    onDownload={handleDownload}
                    onShare={toggleShare}
                    onRename={handleRename}
                    onMove={handleMove}
                    onDelete={handleDelete}
                    selectedIds={selectedIds}
                    toggleSelect={toggleSelect}
                  />
                )
              ) : (
                <EmptyState message="No starred files yet." />
              )}
            </section>

            <section className="mt-8 mb-20 bg-white rounded-xl shadow">
              <h2 className="px-6 py-4 font-bold bg-green-100 border-b">Shared</h2>
              {/* ✅ FIX: was sharedFiles showing starredFiles in grid mode */}
              {sharedFiles.length > 0 ? (
                viewMode === "list" ? (
                  sharedFiles.map((file) => (
                    <FileRow key={file.id} file={file} section="shared" />
                  ))
                ) : (
                  <GridView
                    files={sharedFiles}
                    onOpen={handleOpenItem}
                    activeMenu={activeMenu}
                    setActiveMenu={setActiveMenu}
                    onStar={toggleStar}
                    onDownload={handleDownload}
                    onShare={toggleShare}
                    onRename={handleRename}
                    onMove={handleMove}
                    onDelete={handleDelete}
                    selectedIds={selectedIds}
                    toggleSelect={toggleSelect}
                  />
                )
              ) : (
                <EmptyState message="No shared files or folders yet." />
              )}
            </section>
          </>
        )}
      </div>

      {/* ── Preview Modal ───────────────────────────────────── */}
      {activeFile && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-white w-4/5 h-4/5 rounded-xl flex flex-col">
            <div className="flex justify-between items-center p-4 border-b">
              <span className="font-semibold">{activeFile.name}</span>
              <button onClick={closePreview}>
                <X />
              </button>
            </div>
            <div className="flex-1 bg-gray-100 overflow-auto p-4">
              {previewUrl ? (
                activeFile.mimeType?.startsWith("image/") ? (
                  <img
                    src={previewUrl}
                    className="max-w-full h-auto mx-auto"
                    alt={activeFile.name}
                  />
                ) : activeFile.mimeType === "application/pdf" ? (
                  <iframe
                    src={previewUrl}
                    className="w-full h-full min-h-[600px]"
                    title="preview"
                  />
                ) : activeFile.mimeType?.startsWith("text/") ||
                  activeFile.mimeType === "application/json" ? (
                  <iframe
                    src={previewUrl}
                    className="w-full h-full min-h-[600px]"
                    title="preview"
                  />
                ) : activeFile.mimeType?.startsWith("video/") ? (
                  <video
                    src={previewUrl}
                    controls
                    className="max-w-full mx-auto max-h-[600px]"
                  />
                ) : activeFile.mimeType?.startsWith("audio/") ? (
                  <audio src={previewUrl} controls className="w-full mt-10" />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <p className="text-gray-600">
                      This file type can't be previewed in the browser.
                    </p>
                    <button
                      onClick={() => handleDownload(activeFile)}
                      className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                    >
                      Download to Open
                    </button>
                  </div>
                )
              ) : (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">Loading preview…</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modals ──────────────────────────────────────────── */}
      <ShareModal
        isOpen={shareModalOpen}
        file={selectedFile}
        onClose={() => setShareModalOpen(false)}
        onSend={({ fileId }) => {
          setFiles((prev) =>
            prev.map((f) => (f.id === fileId ? { ...f, shared: true } : f))
          );
        }}
      />

      <NewFolderModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreateFolder}
      />

      <FolderMembersModal
        isOpen={membersModalOpen}
        onClose={() => { setMembersModalOpen(false); setSelectedMembersFolder(null); }}
        folder={selectedMembersFolder}
      />

      <MoveModal
        isOpen={moveModalOpen}
        onClose={() => { setMoveModalOpen(false); setMoveTarget(null); }}
        item={moveTarget}
        folders={files.filter((f) => f.type === "folder")}
        onMove={handleConfirmMove}
      />

      {/* ✅ NEW modals */}
      <RenameModal
        isOpen={renameModal.open}
        item={renameModal.item}
        onClose={() => setRenameModal({ open: false, item: null })}
        onRename={confirmRename}
      />

      <DeleteConfirmModal
        isOpen={deleteModal.open}
        item={deleteModal.item}
        onClose={() => setDeleteModal({ open: false, item: null })}
        onConfirm={confirmDelete}
      />

      {/* ✅ NEW: file details panel */}
      <FileDetailsPanel
        file={detailsFile}
        onClose={() => setDetailsFile(null)}
      />

      {/* ✅ NEW: upload progress */}
      <UploadProgressBar uploads={uploads} onDismiss={dismissUpload} />
    </div>
  );
}

export default Home;