import { useState, useEffect } from "react";
import {
    Trash2, RotateCcw, Folder, FileText, FileImage, File,
    AlertTriangle, X, CheckSquare, Square, Clock, Loader2,
} from "lucide-react";
import DataService from "../service/axios";

// ── helpers ──────────────────────────────────────────────────
const getFileMimeType = (name = "") => {
    const ext = name.split(".").pop().toLowerCase();
    const map = {
        jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif",
        webp: "image/webp", pdf: "application/pdf", txt: "text/plain",
        json: "application/json", mp4: "video/mp4", mp3: "audio/mpeg",
        docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    };
    return map[ext] || "application/octet-stream";
};

 
const timeAgo = (dateStr) => {
    if (!dateStr) return "";
    const diff = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(diff / 86400000);
    if (days === 0) return "Today";
    if (days === 1) return "Yesterday";
    if (days < 30) return `${days} days ago`;
    return new Date(dateStr).toLocaleDateString();
};

// ── FileIcon ──────────────────────────────────────────────────
const FileIcon = ({ item }) => {
    if (item.type === "folder") return <Folder className="text-green-500" size={20} />;
    const mime = item.mimeType || getFileMimeType(item.name);
    if (mime.includes("image")) return <FileImage className="text-blue-400" size={20} />;
    if (mime.includes("pdf")) return <FileText className="text-red-400" size={20} />;
    return <File className="text-gray-400" size={20} />;
};

// ── Confirm Modal ─────────────────────────────────────────────
const ConfirmModal = ({ isOpen, title, message, confirmLabel, onConfirm, onClose, danger }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
                <div className={`p-5 border-b flex justify-between items-center ${danger ? "border-red-100" : "border-gray-100"}`}>
                    <h3 className={`font-bold text-lg flex items-center gap-2 ${danger ? "text-red-600" : "text-gray-800"}`}>
                        {danger && <AlertTriangle size={18} />}
                        {title}
                    </h3>
                    <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-full text-gray-400">
                        <X size={18} />
                    </button>
                </div>
                <p className="px-5 py-4 text-sm text-gray-600 leading-relaxed">{message}</p>
                <div className="px-5 pb-5 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-sm font-medium"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`px-4 py-2 rounded-xl text-white text-sm font-bold ${danger ? "bg-red-600 hover:bg-red-700" : "bg-green-700 hover:bg-green-800"
                            }`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
};

// ── Main Component ────────────────────────────────────────────
export default function RecoveryPage() {
    const [trashedItems, setTrashedItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [confirmModal, setConfirmModal] = useState({
        open: false, title: "", message: "", confirmLabel: "", onConfirm: null, danger: false,
    });
    const [actionLoading, setActionLoading] = useState(false);

    const user = JSON.parse(localStorage.getItem("user"));
    const currentUserId = user?.user_id;

    // ── Fetch trash ───────────────────────────────────────────
    const fetchTrash = async () => {
        if (!currentUserId) return;
        setLoading(true);
        try {
            const res = await DataService.get(`trash/list/${currentUserId}`);
            if (res.data.success) {
                const items = res.data.items.map((i) => ({
                    id: i.trash_id,
                    originalId: i.original_id,
                    name: i.name,
                    type: i.item_type, // "file" | "folder"
                    mimeType: i.item_type === "file" ? getFileMimeType(i.name) : null,
                    deletedAt: i.deleted_at,
                    deletedBy: i.deleted_by_name,
                }));
                setTrashedItems(items);
            }
        } catch (err) {
            console.error("Error fetching trash:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchTrash(); }, [currentUserId]);

    // ── Selection ─────────────────────────────────────────────
    const toggleSelect = (id) => {
        setSelectedIds((prev) => {
            const u = new Set(prev);
            u.has(id) ? u.delete(id) : u.add(id);
            return u;
        });
    };

    const allSelected =
        trashedItems.length > 0 && trashedItems.every((i) => selectedIds.has(i.id));
    const someSelected = trashedItems.some((i) => selectedIds.has(i.id)) && !allSelected;

    const toggleSelectAll = () => {
        if (allSelected) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(trashedItems.map((i) => i.id)));
        }
    };

    // ── Restore single ────────────────────────────────────────
    const restoreItem = async (item) => {
        setActionLoading(true);
        try {
            const res = await DataService.post("trash/restore", {
                trash_id: item.id,
                item_type: item.type,
                original_id: item.originalId,
                user_id: currentUserId,
            });
            if (res.data.success) {
                setTrashedItems((prev) => prev.filter((i) => i.id !== item.id));
                setSelectedIds((prev) => { const u = new Set(prev); u.delete(item.id); return u; });
            }
        } catch { alert("Restore failed"); }
        finally { setActionLoading(false); }
    };

    // ── Permanent delete single ───────────────────────────────
    const permanentDeleteItem = async (item) => {
        setActionLoading(true);
        try {
            const res = await DataService.delete(
                `trash/delete-permanent/${item.id}?item_type=${item.type}&original_id=${item.originalId}&user_id=${currentUserId}`
            );
            if (res.data.success) {
                setTrashedItems((prev) => prev.filter((i) => i.id !== item.id));
                setSelectedIds((prev) => { const u = new Set(prev); u.delete(item.id); return u; });
            }
        } catch { alert("Permanent delete failed"); }
        finally { setActionLoading(false); setConfirmModal((p) => ({ ...p, open: false })); }
    };

    // ── Bulk restore ──────────────────────────────────────────
    const bulkRestore = async () => {
        setActionLoading(true);
        const items = trashedItems.filter((i) => selectedIds.has(i.id));
        for (const item of items) {
            try {
                await DataService.post("trash/restore", {
                    trash_id: item.id,
                    item_type: item.type,
                    original_id: item.originalId,
                    user_id: currentUserId,
                });
                setTrashedItems((prev) => prev.filter((i) => i.id !== item.id));
            } catch { console.warn(`Failed to restore ${item.name}`); }
        }
        setSelectedIds(new Set());
        setActionLoading(false);
        setConfirmModal((p) => ({ ...p, open: false }));
    };

    // ── Bulk permanent delete ─────────────────────────────────
    const bulkPermanentDelete = async () => {
        setActionLoading(true);
        const items = trashedItems.filter((i) => selectedIds.has(i.id));
        for (const item of items) {
            try {
                await DataService.delete(
                    `trash/delete-permanent/${item.id}?item_type=${item.type}&original_id=${item.originalId}&user_id=${currentUserId}`
                );
                setTrashedItems((prev) => prev.filter((i) => i.id !== item.id));
            } catch { console.warn(`Failed to permanently delete ${item.name}`); }
        }
        setSelectedIds(new Set());
        setActionLoading(false);
        setConfirmModal((p) => ({ ...p, open: false }));
    };

    // ── Empty trash ───────────────────────────────────────────
    const emptyTrash = async () => {
        setActionLoading(true);
        try {
            await DataService.delete(`/trash/empty/${currentUserId}`);
            setTrashedItems([]);
        } catch { alert("Empty failed"); }
        finally { setActionLoading(false); setConfirmModal(p => ({ ...p, open: false })); }
    };

    const openRestoreConfirm = (item) =>
        setConfirmModal({
            open: true,
            title: "Restore item?",
            message: `Restore "${item.name}" to its original location?`,
            confirmLabel: "Restore",
            danger: false,
            onConfirm: async () => {
                setActionLoading(true);
                try {
                    await DataService.post("trash/restore", {
                        trash_id: item.id,
                        item_type: item.type,
                        original_id: item.originalId,
                        user_id: currentUserId,
                    });
                    setTrashedItems(prev => prev.filter(i => i.id !== item.id));
                } finally {
                    setActionLoading(false);
                    setConfirmModal(p => ({ ...p, open: false }));
                }
            }
        });

    const openDeleteConfirm = (item) =>
        setConfirmModal({
            open: true,
            title: "Delete permanently?",
            message: `"${item.name}" will be deleted forever.`,
            confirmLabel: "Delete",
            danger: true,
            onConfirm: async () => {
                setActionLoading(true);
                try {
                    await DataService.delete(
                        `trash/delete-permanent/${item.id}?item_type=${item.type}&original_id=${item.originalId}&user_id=${currentUserId}`
                    );
                    setTrashedItems(prev => prev.filter(i => i.id !== item.id));
                } finally {
                    setActionLoading(false);
                    setConfirmModal(p => ({ ...p, open: false }));
                }
            }
        });

    const openBulkRestoreConfirm = () =>
        setConfirmModal({
            open: true,
            title: "Restore Selected",
            message: `Restore ${selectedIds.size} item(s) back to their original locations?`,
            confirmLabel: "Restore All",
            onConfirm: bulkRestore,
            danger: false,
        });

    const openBulkDeleteConfirm = () =>
        setConfirmModal({
            open: true,
            title: "Permanently Delete Selected",
            message: `${selectedIds.size} item(s) will be permanently deleted and cannot be recovered.`,
            confirmLabel: "Delete Forever",
            onConfirm: bulkPermanentDelete,
            danger: true,
        });

    const openEmptyTrashConfirm = () =>
        setConfirmModal({
            open: true,
            title: "Empty Trash",
            message: "All items in trash will be permanently deleted and cannot be recovered. This action cannot be undone.",
            confirmLabel: "Empty Trash",
            onConfirm: emptyTrash,
            danger: true,
        });

    // ── Render ────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-green-50 p-6">
            {/* Header */}
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center">
                            <Trash2 size={20} className="text-red-500" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">Trash</h1>
                            <p className="text-sm text-gray-500">
                                {trashedItems.length} item{trashedItems.length !== 1 ? "s" : ""} in trash
                            </p>
                        </div>
                    </div>

                    {trashedItems.length > 0 && (
                        <button
                            onClick={() => openEmptyTrashConfirm()

                            }
                            className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm"
                        >
                            Empty Trash
                        </button>
                    )}
                </div>

                {/* Info banner */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-5 flex items-center gap-3">
                    <Clock size={16} className="text-amber-500 shrink-0" />
                    <p className="text-sm text-amber-700">
                        Items in trash can be restored or permanently deleted. Restoring returns them to their original location.
                    </p>
                </div>

                {/* Main card */}
                <div className="bg-white rounded-2xl shadow overflow-hidden">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-3 text-green-700">
                            <Loader2 size={32} className="animate-spin" />
                            <p className="text-sm">Loading trash…</p>
                        </div>
                    ) : trashedItems.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-20 text-gray-400 gap-3">
                            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
                                <Trash2 size={36} className="text-gray-300" />
                            </div>
                            <p className="font-semibold text-gray-500">Trash is empty</p>
                            <p className="text-sm">Deleted files and folders will appear here</p>
                        </div>
                    ) : (
                        <>
                            {/* Section header */}
                            <div className="px-5 py-3 bg-green-50 border-b flex items-center gap-3">
                                <button
                                    onClick={toggleSelectAll}
                                    className="text-green-800 hover:text-green-600 transition"
                                    title={allSelected ? "Deselect all" : "Select all"}
                                >
                                    {allSelected ? (
                                        <CheckSquare size={18} />
                                    ) : someSelected ? (
                                        <span className="w-[18px] h-[18px] border-2 border-green-800 rounded flex items-center justify-center inline-flex">
                                            <span className="w-2 h-2 bg-green-800 rounded-sm" />
                                        </span>
                                    ) : (
                                        <Square size={18} />
                                    )}
                                </button>
                                <span className="font-bold text-gray-700 text-sm">
                                    {selectedIds.size > 0 ? `${selectedIds.size} selected` : `${trashedItems.length} items`}
                                </span>
                            </div>

                            {/* Rows */}
                            {trashedItems.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex items-center px-5 py-3.5 border-b hover:bg-green-50 transition gap-3"
                                >
                                    {/* Checkbox */}
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.has(item.id)}
                                        onChange={() => toggleSelect(item.id)}
                                        className="w-4 h-4 accent-green-700 cursor-pointer shrink-0"
                                    />

                                    {/* Icon + name */}
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                        <FileIcon item={item} />
                                        <div className="min-w-0">
                                            <p className="font-medium text-gray-800 truncate">{item.name}</p>
                                            <p className="text-xs text-gray-400 flex items-center gap-1">
                                                <Clock size={10} />
                                                Deleted {timeAgo(item.deletedAt)}
                                                {item.deletedBy && ` by ${item.deletedBy}`}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Type badge */}
                                    <span className={`hidden sm:inline-block text-xs font-semibold px-2 py-0.5 rounded-full ${item.type === "folder"
                                            ? "bg-green-100 text-green-700"
                                            : "bg-gray-100 text-gray-600"
                                        }`}>
                                        {item.type}
                                    </span>

                                    {/* Actions */}
                                    <div className="flex items-center gap-1 shrink-0">
                                        <button
                                            onClick={() => openRestoreConfirm(item)}
                                            disabled={actionLoading}
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 hover:bg-green-100 text-green-700 text-xs font-semibold rounded-lg transition disabled:opacity-50"
                                            title="Restore"
                                        >
                                            <RotateCcw size={13} />
                                            Restore
                                        </button>
                                        <button
                                            onClick={() => openDeleteConfirm(item)}
                                            disabled={actionLoading}
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold rounded-lg transition disabled:opacity-50"
                                            title="Delete forever"
                                        >
                                            <Trash2 size={13} />
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </>
                    )}
                </div>
            </div>

            {/* Bulk action bar */}
            {selectedIds.size > 0 && (
                <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-white border border-gray-200 rounded-2xl px-6 py-3 shadow-xl flex items-center gap-3 flex-wrap justify-center">
                    <p className="font-semibold text-sm text-gray-700">
                        {selectedIds.size} selected
                    </p>
                    <button
                        onClick={openBulkRestoreConfirm}
                        className="px-3 py-2 bg-green-50 text-green-700 rounded-lg text-sm font-semibold hover:bg-green-100 flex items-center gap-1"
                    >
                        <RotateCcw size={14} /> Restore
                    </button>
                    <button
                        onClick={openBulkDeleteConfirm}
                        className="px-3 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-semibold hover:bg-red-100 flex items-center gap-1"
                    >
                        <Trash2 size={14} /> Delete Forever
                    </button>
                    <button
                        onClick={() => setSelectedIds(new Set())}
                        className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-semibold hover:bg-gray-200"
                    >
                        ✕ Clear
                    </button>
                </div>
            )}

            <ConfirmModal
    isOpen={confirmModal.open}
    title={confirmModal.title}
    message={confirmModal.message}
    confirmLabel={confirmModal.confirmLabel}
    onConfirm={confirmModal.onConfirm}
    danger={confirmModal.danger}
    onClose={() => setConfirmModal((p) => ({ ...p, open: false }))}
/>
        </div>
    );
}