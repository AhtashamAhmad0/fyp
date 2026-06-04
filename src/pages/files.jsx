import { useEffect, useState, useRef } from "react";
// Add imports
import mammoth from "mammoth";
import * as XLSX from "xlsx";
import {
  Folder as FolderIcon, MoreVertical, Loader2,
  File, FileText, FileImage, ArrowLeft,
  CheckSquare, Square, Share2,X,
} from "lucide-react";
import DataService from "../service/axios";
import ShareModal from "../component/modal/shareModal";
import FileActionMenu from "../component/modal/fileActionMenu";
import NewFolderModal from "../component/modal/newfoldermodal";
import FolderMembersModal from "../component/modal/folderMembersModal";
import RenameModal from "../component/modal/renamemodal";
import DeleteConfirmModal from "../component/modal/deleteconfirmmodal";
import Breadcrumb from "../component/breadcrumb";
import UploadProgressBar from "../component/uploadprogressbar";
import {
  getFileMimeType, getAvatarColor, getInitials,
} from "../utils/filehelpers";
import MoveModal from "../component/modal/moveModal";

export default function FolderPage() {
  const [items, setItems] = useState([]);
  const [sharedFolders, setSharedFolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeMenu, setActiveMenu] = useState(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [folderHistory, setFolderHistory] = useState([]);
  const [folderFiles, setFolderFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [selectedMembersFolder, setSelectedMembersFolder] = useState(null);
  const [folderMembers, setFolderMembers] = useState({});
  const [dragActive, setDragActive] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);
  const [hoverFolderId, setHoverFolderId] = useState(null);
  const [uploads, setUploads] = useState([]);
  const [renameModal, setRenameModal] = useState({ open: false, item: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, item: null });
  const [moveModal, setMoveModal] = useState({ open: false,item: null,});
  const [selectedIds, setSelectedIds] = useState(new Set());
const [bulkShareQueue, setBulkShareQueue] = useState([]);
const [bulkShareActive, setBulkShareActive] = useState(false);
const [folderNames, setFolderNames] = useState({});
// Add these state variables inside FolderPage()
const [activeFile, setActiveFile] = useState(null);
const [previewUrl, setPreviewUrl] = useState(null);
const [officePreviewHtml, setOfficePreviewHtml] = useState(null);
const [pptxSlides, setPptxSlides] = useState([]);
const [pptxLoading, setPptxLoading] = useState(false);
  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const updated = new Set(prev);
      if (updated.has(id)) updated.delete(id);
      else updated.add(id);
      return updated;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const fileInputRef = useRef();
  const folderInputRef = useRef();
  const folderUploadingRef = useRef(false);
  const fileUploadingRef = useRef(false);

  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  useEffect(() => {
    fetchUserFolders();
    fetchSharedFolders();
  }, [currentUserId]);

  // ─── Upload progress helpers ──────────────────────────────
  const addUpload = (id, name) =>
    setUploads((prev) => [...prev, { id, name, progress: 0, status: "uploading" }]);
  const updateUpload = (id, patch) =>
    setUploads((prev) => prev.map((u) => (u.id === id ? { ...u, ...patch } : u)));
  const dismissUpload = (id) =>
    setUploads((prev) => prev.filter((u) => u.id !== id));

  useEffect(() => {
    const doneIds = uploads.filter((u) => u.status === "done").map((u) => u.id);
    if (!doneIds.length) return;
    const t = setTimeout(() => {
      setUploads((prev) => prev.filter((u) => !doneIds.includes(u.id)));
    }, 3000);
    return () => clearTimeout(t);
  }, [uploads]);

  // ─── Avatar helpers ───────────────────────────────────────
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

  const fetchFolderMembers = async (folderId) => {
    if (folderMembers[folderId]) return;
    try {
      const res = await DataService.get(`share-folder/members/${folderId}`);
      if (res.data.success) {
        setFolderMembers((prev) => ({ ...prev, [folderId]: res.data.members }));
      }
    } catch { /* silently fail */ }
  };

  // ─── Data fetching ────────────────────────────────────────
  const fetchUserFolders = async () => {
    if (!currentUserId) return;
    try {
      setLoading(true);
      const response = await DataService.get(`folder/list/${currentUserId}`);
      if (response.data.success) {
        const rootFolders = response.data.folders.filter((f) => !f.parent_id);
        setItems(rootFolders);
        rootFolders.forEach((f) => fetchFolderMembers(f.folder_id));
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
      const response = await DataService.get(
        `share-folder/folders-with-me/${currentUserId}`
      );
      if (response.data.success && response.data.folders?.length > 0) {
        const mapped = response.data.folders.map((sf) => ({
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
        mapped.forEach((f) => fetchFolderMembers(f.folder_id));
      
      // ✅ Store shared folder names too
      setFolderNames((prev) => {
        const updated = { ...prev };
        mapped.forEach((f) => {
          updated[f.folder_id] = f.name;
        });
        return updated;
      });
    }
    } catch (error) {
      console.warn("Could not load shared folders:", error.message);
    }
  };

  // ─── openFolder ───────────────────────────────────────────
  const openFolder = async (folderId) => {
  setFolderHistory((prev) => [...prev, currentFolderId]);
  setCurrentFolderId(folderId);
  
  // ✅ Capture name BEFORE clearing folderFiles
const folderEntry = [...items, ...sharedFolders, ...folderFiles]
    .find((f) => f.folder_id === folderId);
  if (folderEntry?.name) {
    setFolderNames((prev) => ({ ...prev, [folderId]: folderEntry.name }));
  }


  // ✅ Clear old folder contents immediately so stale data doesn't show
    setFolderHistory((prev) => [...prev, currentFolderId]);
  setCurrentFolderId(folderId);
  setFolderFiles([]); // clear AFTER capturing name

  await loadFolderContents(folderId);
};

 const loadFolderContents = async (folderId) => {
  setLoadingFiles(true);
  try {
    const parentFolder = [...items, ...sharedFolders].find(
      (f) => f.folder_id === folderId
    );
    const folderPermission = parentFolder?.permission ?? "edit";
    const folderIsOwned = parentFolder?.isOwner !== false;

    const [foldersRes, folderFilesRes] = await Promise.all([
      DataService.get(`folder/subfolders/${folderId}`),
      DataService.get(`files/folder/${folderId}`),
    ]);

    let contents = [];

    if (foldersRes.data.success) {
      const subFolders = foldersRes.data.folders.map((f) => ({
        id: `folder_${f.folder_id}`,
        folder_id: f.folder_id,
        name: f.name,
        type: "folder",
        is_starred: false,
        starred: false,
        parent_id: folderId,
        permission:
          f.owner_id === parseInt(currentUserId) ? "edit" : folderPermission,
        isOwner: f.owner_id === parseInt(currentUserId),
        shared: false,
        createdAt: f.created_date,
      }));
      contents = [...contents, ...subFolders];
      subFolders.forEach((f) => fetchFolderMembers(f.folder_id));

        // ✅ Store ALL subfolder names so breadcrumb can resolve them later
      setFolderNames((prev) => {
        const updated = { ...prev };
        subFolders.forEach((f) => {
          updated[f.folder_id] = f.name;
        });
        return updated;
      });
    
    }
    

    if (folderFilesRes.data.success) {
      const mappedFiles = folderFilesRes.data.files.map((f) => {
        const isFileOwner = f.uploader_id === parseInt(currentUserId);
        const permission = isFileOwner
          ? "edit"
          : folderIsOwned
            ? "edit"
            : folderPermission;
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
          size: f.size,
        };
      });
      contents = [...contents, ...mappedFiles];
    }

    // ✅ REPLACE entirely — don't merge with old contents
    setFolderFiles(contents);

  } catch (error) {
    console.error("Error loading folder contents:", error);
  } finally {
    setLoadingFiles(false);
  }
};

  const goBack = () => {
    const prev = [...folderHistory];
    const last = prev.pop();
    setFolderHistory(prev);
    const parentId = last ?? null;
    setCurrentFolderId(parentId);
    clearSelection();
    // ✅ Always clear before loading
  setFolderFiles([]);
    if (parentId === null) {
      setFolderFiles([]);
    } else {
      loadFolderContents(parentId);
    }
  };

  const navigateTo = (id) => {
    if (id === null) {
      setFolderHistory([]);
      setCurrentFolderId(null);
      setFolderFiles([]);
      clearSelection();
      return;
    }
    const idx = folderHistory.findIndex((h) => h === id);
    if (idx !== -1) {
      setFolderHistory((prev) => prev.slice(0, idx));
      setCurrentFolderId(id);
       // ✅ Clear before loading
    setFolderFiles([]);
      clearSelection();
      loadFolderContents(id);
    }
  };

  const getFileIcon = (file) => {
    if (file.type === "folder") return <FolderIcon className="text-green-600" size={22} />;
    if (file.mimeType?.includes("image")) return <FileImage className="text-green-500" size={22} />;
    if (file.mimeType?.includes("pdf")) return <FileText className="text-red-500" size={22} />;
    return <File className="text-gray-500" size={22} />;
  };

  // ─── Section header with select all ──────────────────────
  const SectionHeader = ({ label, sectionFiles }) => {
    const sectionIds = sectionFiles.map((f) => f.id);
    const allSelected = sectionIds.length > 0 && sectionIds.every((id) => selectedIds.has(id));
    const someSelected = sectionIds.some((id) => selectedIds.has(id)) && !allSelected;

    const toggleSection = () => {
      setSelectedIds((prev) => {
        const updated = new Set(prev);
        if (allSelected) {
          sectionIds.forEach((id) => updated.delete(id));
        } else {
          sectionIds.forEach((id) => updated.add(id));
        }
        return updated;
      });
    };

    return (
      <div className="px-6 py-3 font-bold bg-green-100 border-b flex items-center gap-3">
        <button
          onClick={toggleSection}
          className="flex items-center justify-center text-green-800 hover:text-green-600 transition"
          title={allSelected ? "Deselect all" : "Select all"}
        >
          {allSelected ? (
            <CheckSquare size={18} />
          ) : someSelected ? (
            <span className="w-[18px] h-[18px] border-2 border-green-800 rounded flex items-center justify-center">
              <span className="w-2 h-2 bg-green-800 rounded-sm" />
            </span>
          ) : (
            <Square size={18} />
          )}
        </button>
        <span>{label}</span>
        {sectionIds.length > 0 && (
          <span className="ml-auto text-xs font-normal text-gray-500">
            {sectionIds.filter((id) => selectedIds.has(id)).length > 0
              ? `${sectionIds.filter((id) => selectedIds.has(id)).length} selected`
              : `${sectionIds.length} items`}
          </span>
        )}
      </div>
    );
  };

  // ─── Actions ──────────────────────────────────────────────
const toggleStar = async (item) => {
  try {
    if (item.type === "folder") {
      await DataService.post("folder/star/toggle", {
        folder_id: item.folder_id,
        user_id: parseInt(currentUserId),
      });
      setItems((prev) =>
        prev.map((f) =>
          f.folder_id === item.folder_id ? { ...f, is_starred: !f.is_starred } : f
        )
      );
      setFolderFiles((prev) =>
        prev.map((f) =>
          f.folder_id === item.folder_id ? { ...f, starred: !f.starred } : f
        )
      );
    } else {
      const isStarred = item.starred;
      if (isStarred) {
        await DataService.delete("star/file", {
          data: { user_id: parseInt(currentUserId), file_id: item.file_id },
        });
      } else {
        await DataService.post("star/file", {
          user_id: parseInt(currentUserId),
          file_id: item.file_id,
        });
      }
      setFolderFiles((prev) =>
        prev.map((f) =>
          f.id === item.id ? { ...f, starred: !isStarred } : f
        )
      );
    }
  } catch {
    alert("Star update failed");
  }
  setActiveMenu(null);
};

const handleDownload = async (item) => {
  try {
    if (item.type === "folder") {
      const response = await DataService.get(
        `folder/download/${item.folder_id}`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${item.name}.zip`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } else {
      const response = await DataService.get(
        `files/download/${item.file_id}`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = item.name;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    }
  } catch {
    alert("Download failed");
  }
  setActiveMenu(null);
};
const handleOpenFile = async (file) => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  setActiveFile(file);
  setPreviewUrl(null);
  setOfficePreviewHtml(null);
  setPptxSlides([]);

  if (!file.file_id) return;

  try {
    const mimeType = file.mimeType || "";

    // ── PPTX ──
    if (mimeType.includes("presentationml") || file.name?.toLowerCase().endsWith(".pptx")) {
      setPptxLoading(true);
      try {
        const res = await DataService.get(`file/preview-pptx/${file.file_id}`);
        if (res.data.success) {
          setPptxSlides(res.data.slides);
        } else {
          alert("Could not convert presentation");
        }
      } finally {
        setPptxLoading(false);
      }
      return;
    }

    // ── Download blob for everything else ──
    const response = await DataService.get(`files/download/${file.file_id}`, {
      responseType: "blob",
    });
    const resolvedMime = mimeType || response.data.type || "application/octet-stream";
    const blob = new Blob([response.data], { type: resolvedMime });

    // ── DOCX ──
    if (resolvedMime.includes("wordprocessingml") || file.name?.toLowerCase().endsWith(".docx")) {
      const arrayBuffer = await blob.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      setOfficePreviewHtml(result.value);
      return;
    }

    // ── XLSX ──
    if (resolvedMime.includes("spreadsheetml") || file.name?.toLowerCase().endsWith(".xlsx")) {
      const arrayBuffer = await blob.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer, { type: "array" });
      const sheetName = workbook.SheetNames[0];
      const html = XLSX.utils.sheet_to_html(workbook.Sheets[sheetName]);
      setOfficePreviewHtml(`
        <style>
          table { border-collapse: collapse; width: 100%; font-size: 13px; }
          td, th { border: 1px solid #d1d5db; padding: 6px 10px; }
          th { background: #f0fdf4; font-weight: 600; }
          tr:nth-child(even) { background: #f9fafb; }
        </style>
        ${html}
      `);
      return;
    }

    // ── Everything else ──
    setPreviewUrl(URL.createObjectURL(blob));
  } catch {
    console.error("Error previewing file");
  }
};

const closePreview = () => {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  setActiveFile(null);
  setPreviewUrl(null);
  setOfficePreviewHtml(null);
  setPptxSlides([]);
};

const handleOpenInNewTab = async (file) => {
  try {
    const response = await DataService.get(`files/download/${file.file_id}`, {
      responseType: "blob",
    });
    const blob = new Blob([response.data], { type: file.mimeType });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, "_blank");
    setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
  } catch {
    alert("Failed to open file");
  }
};

  const handleDelete = (item) => {
    setDeleteModal({ open: true, item });
    setActiveMenu(null);
  };
const handleMove = (item) => {
  setMoveModal({
    open: true,
    item,
  });

  setActiveMenu(null);
};
 const handleConfirmMove = async (destinationFolderId) => {
  const item = moveModal.item;

  if (!item) return;

  // prevent moving into same folder
  if (
    item.type === "file" &&
    item.folder_id === destinationFolderId
  ) {
    alert("File already exists in this folder");
    return;
  }

  if (
    item.type === "folder" &&
    item.parent_id === destinationFolderId
  ) {
    alert("Folder already exists here");
    return;
  }

  try {
    setLoading(true);

    let response;

    // ─── MOVE FOLDER ─────────────────────
    if (item.type === "folder") {
      response = await DataService.post("files/moveFolder", {
        folder_id: item.folder_id,
        new_parent_id: destinationFolderId,
        user_id: parseInt(currentUserId),
      });
    }

    // ─── MOVE FILE ───────────────────────
    else {
      response = await DataService.put("files/move", {
        file_id: item.file_id,
        new_folder_id: destinationFolderId,
        user_id: parseInt(currentUserId),
      });
    }

    if (response.data.success) {
      // remove moved item from current UI
      setFolderFiles((prev) =>
        prev.filter((f) => f.id !== item.id)
      );

      // refresh root OR current folder
      if (currentFolderId) {
        await loadFolderContents(currentFolderId);
      } else {
        await fetchUserFolders();
      }

      // close modal
      setMoveModal({
        open: false,
        item: null,
      });
    }
  } catch (error) {
    console.error("Move failed", error);
    alert("Move failed");
  } finally {
    setLoading(false);
  }
};

  const confirmDelete = async () => {
    const item = deleteModal.item;
    if (!item) return;
    try {
      setLoading(true);
      let response;
      if (item.type === "folder") {
        response = await DataService.delete(`folder/delete/${item.folder_id}`);
      } else {
        response = await DataService.delete(
          `files/delete/${item.file_id}?user_id=${currentUserId}`
        );
      }
      if (response.data.success) {
        if (item.type === "folder") {
          setItems((prev) => prev.filter((f) => f.folder_id !== item.folder_id));
          setSharedFolders((prev) =>
            prev.filter((f) => f.folder_id !== item.folder_id)
          );
        }
        setFolderFiles((prev) => prev.filter((f) => f.id !== item.id));
      }
    } catch {
      alert("Failed to delete from server");
    } finally {
      setLoading(false);
      setDeleteModal({ open: false, item: null });
    }
  };
// ── trash confirmDelete (FolderPage) ───────────────────────────────
// const confirmDelete = async () => {
//   const item = deleteModal.item;
//   if (!item) return;
//   try {
//     setLoading(true);
//     const response = await DataService.post("trash/move-to-trash", {
//       item_type: item.type,
//       original_id: item.type === "folder" ? item.folder_id : item.file_id,
//       name: item.name,
//       user_id: parseInt(currentUserId),
//     });
//     if (response.data.success) {
//       if (item.type === "folder") {
//         setItems((prev) => prev.filter((f) => f.folder_id !== item.folder_id));
//         setSharedFolders((prev) => prev.filter((f) => f.folder_id !== item.folder_id));
//       }
//       setFolderFiles((prev) => prev.filter((f) => f.id !== item.id));
//     }
//   } catch {
//     alert("Failed to move item to trash");
//   } finally {
//     setLoading(false);
//     setDeleteModal({ open: false, item: null });
//   }
// };
  const handleRename = (item) => {
    setRenameModal({ open: true, item });
    setActiveMenu(null);
  };

  const confirmRename = async (newName) => {
    const item = renameModal.item;
    try {
      let response;
      if (item.type === "folder") {
        response = await DataService.put("folder/rename", {
          folder_id: item.folder_id,
          new_name: newName,
          user_id: parseInt(currentUserId),
        });
      } else {
        response = await DataService.put("files/rename", {
          file_id: item.file_id,
          new_name: newName,
          user_id: parseInt(currentUserId),
        });
      }
      if (response.data.success) {
        setItems((prev) =>
          prev.map((f) =>
            f.folder_id === item.folder_id ? { ...f, name: newName } : f
          )
        );
        setSharedFolders((prev) =>
          prev.map((f) =>
            f.folder_id === item.folder_id ? { ...f, name: newName } : f
          )
        );
        setFolderFiles((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, name: newName } : f))
        );
      }
    } catch {
      alert("Rename failed");
    }
  };

  // ─── Bulk helpers ─────────────────────────────────────────
  const allRootFolders = [
    ...items,
    ...sharedFolders.filter(
      (sf) => !items.find((i) => i.folder_id === sf.folder_id)
    ),
  ];

  const getSelectedItems = () =>
    [...selectedIds].map((id) => {
      const fromFolder = folderFiles.find((f) => f.id === id);
      if (fromFolder) return fromFolder;
      const rootMatch = allRootFolders.find((f) => `folder_${f.folder_id}` === id);
      return rootMatch
        ? { ...rootMatch, id: `folder_${rootMatch.folder_id}`, type: "folder" }
        : null;
    }).filter(Boolean);

  const bulkDelete = async () => {
    const items = getSelectedItems();
    if (items.length === 0) return;
    for (const item of items) {
      try {
        if (item.type === "folder") {
          await DataService.delete(`folder/delete/${item.folder_id}`);
          setItems((prev) => prev.filter((f) => f.folder_id !== item.folder_id));
          setSharedFolders((prev) =>
            prev.filter((f) => f.folder_id !== item.folder_id)
          );
        } else {
          await DataService.delete(
            `files/delete/${item.file_id}?user_id=${currentUserId}`
          );
        }
        setFolderFiles((prev) => prev.filter((f) => f.id !== item.id));
      } catch {
        console.warn(`Failed to delete ${item.name}`);
      }
    }
    clearSelection();
  };

  // ── trash bulkDelete (FolderPage) ──────────────────────────────────
// const bulkDelete = async () => {
//   const items = getSelectedItems();
//   if (items.length === 0) return;
//   for (const item of items) {
//     try {
//       const response = await DataService.post("trash/move-to-trash", {
//         item_type: item.type,
//         original_id: item.type === "folder" ? item.folder_id : item.file_id,
//         name: item.name,
//         user_id: parseInt(currentUserId),
//       });
//       if (response.data.success) {
//         if (item.type === "folder") {
//           setItems((prev) => prev.filter((f) => f.folder_id !== item.folder_id));
//           setSharedFolders((prev) => prev.filter((f) => f.folder_id !== item.folder_id));
//         }
//         setFolderFiles((prev) => prev.filter((f) => f.id !== item.id));
//       }
//     } catch {
//       console.warn(`Failed to trash ${item.name}`);
//     }
//   }
//   clearSelection();
// };

  const bulkDownload = async () => {
    const items = getSelectedItems();
    for (const item of items) await handleDownload(item);
    clearSelection();
  };

  const bulkStar = async () => {
    const items = getSelectedItems();
    for (const item of items) await toggleStar(item);
    clearSelection();
  };

  const bulkShare = () => {
  const items = getSelectedItems();
  if (items.length === 0) return;
  setBulkShareQueue(items);
  setBulkShareActive(true);
  setSelectedFolder({ ...items[0], type: items[0].type || "folder" });
  setShareModalOpen(true);
  clearSelection();
};
const handleShareModalClose = () => {
  setShareModalOpen(false);
  if (bulkShareActive && bulkShareQueue.length > 1) {
    const remaining = bulkShareQueue.slice(1);
    setBulkShareQueue(remaining);
    setSelectedFolder({ ...remaining[0], type: remaining[0].type || "folder" });
    setTimeout(() => setShareModalOpen(true), 150);
  } else {
    setBulkShareQueue([]);
    setBulkShareActive(false);
    setSelectedFolder(null);
  }
};
  // ─── File Upload ──────────────────────────────────────────
  const handleFileUpload = async (e) => {
    const selectedFiles = Array.from(e.target.files);
    if (selectedFiles.length === 0) return;

    try {
      for (const file of selectedFiles) {

        // ✅ Correct current list source
        const currentList = currentFolderId ? folderFiles : items;

        const duplicate = currentList.find(
          (f) =>
            f.type === "file" &&
            f.name.toLowerCase() === file.name.toLowerCase()
        );

        if (duplicate) {
          const overwrite = window.confirm(
            `"${file.name}" already exists. Replace it?`
          );
          if (!overwrite) continue;

          try {
            await DataService.delete(
              `files/delete/${duplicate.file_id}?user_id=${currentUserId}`
            );
          } catch { }
        }

        const uploadId = `${Date.now()}_${file.name}`;
        addUpload(uploadId, file.name);

        const formData = new FormData();
        formData.append("file", file);
        formData.append("uploader_id", currentUserId);

        if (currentFolderId) {
          formData.append("folder_id", currentFolderId);
        }

        await DataService.post("file/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (evt) => {
            if (evt.total) {
              updateUpload(uploadId, {
                progress: Math.round((evt.loaded / evt.total) * 100),
              });
            }
          },
        });

        updateUpload(uploadId, { status: "done", progress: 100 });
      }

      // ✅ Correct refresh logic
      if (currentFolderId) {
        await loadFolderContents(currentFolderId);
      } else {
        await fetchUserFolders();
      }
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      if (e.target?.value !== undefined) e.target.value = "";
    }
  };


  // ─── Folder Upload ────────────────────────────────────────
  const handleFolderUpload = async (e) => {
    const uploadedFiles = Array.from(e.target.files);
    if (uploadedFiles.length === 0) return;
    if (folderUploadingRef.current) return;
    folderUploadingRef.current = true;

    const rootFolderName = uploadedFiles[0].webkitRelativePath.split("/")[0];
    const uploadId = `folder_${Date.now()}`;
    addUpload(uploadId, rootFolderName);

    try {
      const formData = new FormData();
      formData.append("owner_id", currentUserId);
      formData.append("folder_name", rootFolderName);
      if (currentFolderId !== null) {
        formData.append("parent_id", currentFolderId);
      }
      uploadedFiles.forEach((file, index) => {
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
      if (currentFolderId !== null) {
        await loadFolderContents(currentFolderId);
      } else {
        await fetchUserFolders();
      }
    } catch {
      updateUpload(uploadId, { status: "error", errorMsg: "Folder upload failed" });
    } finally {
      if (e.target?.value !== undefined) e.target.value = "";
      folderUploadingRef.current = false;
    }
  };

  // ─── Create Folder ────────────────────────────────────────
  const handleCreateFolder = async (folderName) => {
    try {
      const response = await DataService.post("folder/create", {
        name: folderName,
        owner_id: currentUserId,
        parent_id: currentFolderId ?? null,
      });
      if (response.data.success) {
        const newFolder = {
          folder_id: response.data.folder_id,
          name: folderName,
          type: "folder",
          is_starred: false,
          isOwner: true,
          permission: "edit",
          created_date: new Date(),
          created_time: new Date().toLocaleTimeString(),
        };
        if (currentFolderId === null) {
          setItems((prev) => [...prev, newFolder]);
        } else {
          setFolderFiles((prev) => [
            ...prev,
            {
              id: `folder_${response.data.folder_id}`,
              folder_id: response.data.folder_id,
              name: folderName,
              type: "folder",
              starred: false,
              permission: "edit",
              isOwner: true,
              shared: false,
              createdAt: new Date(),
            },
          ]);
        }
        setModalOpen(false);
      }
    } catch {
      alert("Failed to create folder");
    }
  };

  // ─── Drag & Drop ──────────────────────────────────────────
  const handleGlobalDragEnter = (e) => {
    e.preventDefault();
    setDragCounter((c) => c + 1);
    setDragActive(true);
  };
  const handleGlobalDragLeave = (e) => {
    e.preventDefault();
    setDragCounter((c) => {
      const next = c - 1;
      if (next <= 0) setDragActive(false);
      return next;
    });
  };
  const handleGlobalDragOver = (e) => e.preventDefault();

  const uploadToSpecificFolder = async (droppedFiles, targetFolderId) => {
    for (const file of droppedFiles) {
      const uploadId = `${Date.now()}_${file.name}`;
      addUpload(uploadId, file.name);
      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("uploader_id", currentUserId);
        formData.append("folder_id", targetFolderId);
        await DataService.post("file/upload", formData, {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (evt) => {
            updateUpload(uploadId, {
              progress: Math.round((evt.loaded / evt.total) * 100),
            });
          },
        });
        updateUpload(uploadId, { status: "done", progress: 100 });
      } catch {
        updateUpload(uploadId, { status: "error", errorMsg: `Failed: ${file.name}` });
      }
    }
    if (currentFolderId === targetFolderId) {
      await loadFolderContents(targetFolderId);
    } else {
      await fetchUserFolders();
    }
  };

  const handleDropOnFolder = async (e, folderId) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    setDragCounter(0);
    setHoverFolderId(null);
    const droppedFiles = Array.from(e.dataTransfer.files);
    if (droppedFiles.length === 0) return;
    await uploadToSpecificFolder(droppedFiles, folderId);
  };

  // ─── Render ───────────────────────────────────────────────
  return (
    <div
      className={`p-6 min-h-screen relative transition ${
        dragActive ? "bg-green-100" : "bg-green-50"
      }`}
      onDragEnter={handleGlobalDragEnter}
      onDragLeave={handleGlobalDragLeave}
      onDragOver={handleGlobalDragOver}
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-gray-800">My Folders</h1>
        <div className="flex gap-3">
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
          <button
            onClick={() => setModalOpen(true)}
            className="border border-green-800 text-green-800 px-4 py-2 rounded-lg hover:bg-green-50"
          >
            New Folder
          </button>
        </div>
      </div>

      {/* Breadcrumb */}
      {currentFolderId !== null && (
        <div className="mb-3">
          <Breadcrumb
            history={folderHistory}
            files={[
              ...allRootFolders.map((f) => ({ ...f, folder_id: f.folder_id })),
              ...folderFiles.filter((f) => f.type === "folder"),
            ]}
            currentId={currentFolderId}
            onNavigate={navigateTo}
            folderNames={folderNames}   
          />
        </div>
      )}

      {/* Back Button */}
      {currentFolderId !== null && (
        <button
          onClick={goBack}
          className="flex items-center gap-2 text-green-700 font-semibold mb-4"
        >
          <ArrowLeft size={18} /> Back
        </button>
      )}

      {/* Avatar in open folder */}
      <>
        {(() => {
          const currentFolder = [...items, ...sharedFolders, ...folderFiles].find(
            (f) => f.folder_id === currentFolderId
          );
          return currentFolder ? (
            <div className="bg-white rounded-xl shadow px-6 py-4 mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">Shared Members</h2>
                <p className="text-sm text-gray-500">
                  People who have access to this folder
                </p>
              </div>
              <AvatarStack folderId={currentFolderId} folderData={currentFolder} />
            </div>
          ) : null;
        })()}
      </>

      {/* ── FOLDER OPEN ──────────────────────────────────────── */}
      {currentFolderId !== null && (
        <div className="mb-6">
          <div className="flex justify-end mb-4 gap-3">
            <button
              onClick={() => fileInputRef.current.click()}
              className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
            >
              Upload File
            </button>
            <button
              onClick={() => folderInputRef.current.click()}
              className="bg-green-800 hover:bg-green-700 text-white px-4 py-2 rounded-lg"
            >
              Upload Folder
            </button>
          </div>

          <div className="bg-white rounded-xl shadow">
            {loadingFiles ? (
              <div className="p-10 flex justify-center items-center gap-2 text-green-700">
                <Loader2 className="animate-spin" /> Loading…
              </div>
            ) : folderFiles.length > 0 ? (
              <>
                <SectionHeader label="Folder Contents" sectionFiles={folderFiles} />
                {folderFiles.map((file) => {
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
                        if (file.type === "folder") handleDropOnFolder(e, file.folder_id);
                      }}
                      className={`flex items-center justify-between px-6 py-4 border-b relative transition
                        ${hoverFolderId === file.folder_id
                          ? "bg-green-200 ring-2 ring-green-500"
                          : "hover:bg-green-50"
                        }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.has(file.id)}
                        onChange={() => toggleSelect(file.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="mr-4 w-4 h-4 accent-green-700 cursor-pointer shrink-0"
                      />
                      <div
                        className="flex items-center gap-3 flex-1 cursor-pointer"
                        onClick={() =>
                           file.type === "folder" ? openFolder(file.folder_id) : handleOpenFile(file)
                        }
                      >
                        {getFileIcon(file)}
                        <div>
                          <span className="font-medium text-gray-800">{file.name}</span>
                          {!file.isOwner && file.type === "file" && (
                            <p className="text-xs text-gray-400">Uploaded by another user</p>
                          )}
                        </div>
                      </div>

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
                              setSelectedFolder({ ...f, type: f.type || "folder" });
                              setShareModalOpen(true);
                              setActiveMenu(null);
                            }}
                            onRename={handleRename}
                            onDelete={handleDelete}
                            onMove={handleMove}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </>
            ) : (
              <div className="p-6 text-center text-gray-500">This folder is empty.</div>
            )}
          </div>
        </div>
      )}

      {/* ── Bulk action bar ─────────────────────────────────── */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-white border border-gray-200 rounded-2xl px-6 py-3 shadow-xl flex items-center gap-3 flex-wrap justify-center">
          <p className="font-semibold text-sm text-gray-700 mr-2">
            {selectedIds.size} selected
          </p>
          <button
            onClick={bulkStar}
            className="px-3 py-2 bg-yellow-50 text-yellow-700 rounded-lg text-sm font-semibold hover:bg-yellow-100 flex items-center gap-1"
          >
            ⭐ Star
          </button>
          <button
            onClick={bulkShare}
            className="px-3 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-semibold hover:bg-blue-100 flex items-center gap-1"
          >
            <Share2 size={14} /> Share
          </button>
          <button
            onClick={bulkDownload}
            className="px-3 py-2 bg-indigo-50 text-indigo-700 rounded-lg text-sm font-semibold hover:bg-indigo-100 flex items-center gap-1"
          >
            ⬇ Download
          </button>
          <button
            onClick={bulkDelete}
            className="px-3 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-semibold hover:bg-red-100 flex items-center gap-1"
          >
            🗑 Delete
          </button>
          <button
            onClick={clearSelection}
            className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200 flex items-center gap-1"
          >
            ✕ Clear
          </button>
        </div>
      )}

      {/* ── ROOT: own + shared folders ────────────────────── */}
      {currentFolderId === null && (
        <div className="bg-white rounded-xl shadow">
          {loading ? (
            <div className="p-10 flex justify-center items-center gap-2 text-green-700">
              <Loader2 className="animate-spin" /> Loading folders…
            </div>
          ) : allRootFolders.length > 0 ? (
            <>
              <SectionHeader
                label="My Folders"
                sectionFiles={allRootFolders.map((f) => ({
                  ...f,
                  id: `folder_${f.folder_id}`,
                }))}
              />
              {allRootFolders.map((item) => {
                const dateStr = item.created_date
                  ? new Date(item.created_date).toLocaleDateString()
                  : "";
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
                      ${hoverFolderId === item.folder_id
                        ? "bg-green-200 ring-2 ring-green-500"
                        : "hover:bg-green-50"
                      }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedIds.has(`folder_${item.folder_id}`)}
                      onChange={() => toggleSelect(`folder_${item.folder_id}`)}
                      onClick={(e) => e.stopPropagation()}
                      className="mr-4 w-4 h-4 accent-green-700 cursor-pointer shrink-0"
                    />
                    <div
                      className="flex items-center gap-3 flex-1 cursor-pointer"
                      onClick={() => openFolder(item.folder_id)}
                    >
                      <FolderIcon className="text-green-600" size={22} />
                      <div>
                        <span className="font-medium text-gray-800">{item.name}</span>
                        {isShared && (
                          <p className="text-xs text-gray-500">
                            Shared by {item.shared_by} •{" "}
                            {item.can_edit ? "Can Edit" : "Can View"}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="hidden md:flex flex-col text-right mr-8 w-32">
                      <span className="text-sm text-gray-600">{dateStr}</span>
                      <span className="text-xs text-gray-400">{timeStr}</span>
                    </div>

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
                           onMove={handleMove}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </>
          ) : (
            <div className="p-10 text-center text-gray-500">No folders found.</div>
          )}
        </div>
      )}

{/* ── Preview Modal ───────────────────────────────────── */}
{activeFile && (
  <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
    <div className="bg-white w-4/5 h-4/5 rounded-xl flex flex-col">
      <div className="flex justify-between items-center p-4 border-b">
        <span className="font-semibold truncate max-w-[60%]">{activeFile.name}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleOpenInNewTab(activeFile)}
            className="flex items-center gap-1 bg-green-50 text-green-800 border border-green-800 px-3 py-1.5 rounded-lg text-sm hover:bg-green-100"
          >
            🔗 Open in New Tab
          </button>
          <button
            onClick={() => handleDownload(activeFile)}
            className="flex items-center gap-1 bg-green-800 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700"
          >
            ⬇ Download
          </button>
          <button onClick={closePreview} className="p-1 hover:bg-gray-100 rounded-full ml-1">
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 bg-gray-100 overflow-auto p-4">
        {pptxLoading ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-gray-500">Converting slides, please wait…</p>
          </div>
        ) : pptxSlides.length > 0 ? (
          <div className="flex flex-col gap-6 max-w-4xl mx-auto">
            {pptxSlides.map((slide) => (
              <div key={slide.slide} className="bg-white rounded-lg shadow overflow-hidden">
                <div className="bg-gray-200 px-4 py-1 text-xs text-gray-500 font-medium">
                  Slide {slide.slide}
                </div>
                <img
                  src={`data:image/png;base64,${slide.data}`}
                  alt={`Slide ${slide.slide}`}
                  className="w-full"
                />
              </div>
            ))}
          </div>
        ) : officePreviewHtml ? (
          <div
            className="bg-white rounded-lg p-8 max-w-5xl mx-auto shadow overflow-auto"
            dangerouslySetInnerHTML={{ __html: officePreviewHtml }}
          />
        ) : previewUrl ? (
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
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-6">
              <div className="bg-white rounded-2xl shadow-md px-10 py-8 flex flex-col items-center gap-4 max-w-sm w-full">
                <div className="text-5xl">📄</div>
                <p className="font-semibold text-gray-700 text-center">{activeFile.name}</p>
                <p className="text-sm text-gray-500 text-center">
                  This file type cannot be previewed in the browser.
                </p>
                <button
                  onClick={() => handleDownload(activeFile)}
                  className="w-full flex items-center justify-center gap-2 bg-green-800 text-white px-4 py-2.5 rounded-lg hover:bg-green-700 font-semibold text-sm"
                >
                  ⬇ Download
                </button>
              </div>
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
      <NewFolderModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreate={handleCreateFolder}
      />

    {shareModalOpen && (
  <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/50">
    <ShareModal
      isOpen={shareModalOpen}
      file={selectedFolder}
      onClose={handleShareModalClose}
      onSend={(data) => console.log("Sharing folder:", data)}
    />
  </div>
)}

      <FolderMembersModal
        isOpen={membersModalOpen}
        onClose={() => {
          setMembersModalOpen(false);
          setSelectedMembersFolder(null);
        }}
        folder={selectedMembersFolder}
      />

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
<MoveModal
  isOpen={moveModal.open}
  onClose={() =>
    setMoveModal({
      open: false,
      item: null,
    })
  }
  item={moveModal.item}
  folders={[
    ...items.map((f) => ({
      ...f,
      type: "folder",
    })),
    ...folderFiles.filter((f) => f.type === "folder"),
  ]}
  onMove={handleConfirmMove}
/>
      <UploadProgressBar uploads={uploads} onDismiss={dismissUpload} />
    </div>
  );
}