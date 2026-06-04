import { useState, useEffect } from "react";
import {
  Bell, Share2, Folder, FileText, Upload,
  CheckCheck, RefreshCw, FolderPlus, ArrowRight,
  FolderOpen,
} from "lucide-react";
import DataService from "../service/axios";

// ── Action metadata ──────────────────────────────────────────────────────────
const ACTION_META = {
  file_share:         { label: "File share",    color: "blue" },
  folder_share:       { label: "Folder share",  color: "indigo" },
  file_upload:        { label: "Upload",        color: "green" },
  folder_upload:      { label: "Folder upload", color: "green" },
  // folder_edit with "uploaded a file" in description is treated as a file upload
  folder_edit_upload: { label: "Upload",        color: "green" },
  file_delete:        { label: "Deleted",       color: "red" },
  folder_delete:      { label: "Deleted",       color: "red" },
  file_rename:        { label: "Renamed",       color: "yellow" },
  folder_rename:      { label: "Renamed",       color: "yellow" },
  file_move:          { label: "Moved",         color: "purple" },
  folder_move:        { label: "Moved",         color: "purple" },
  folder_create:      { label: "New folder",    color: "green" },
  folder_edit:        { label: "Edited",        color: "gray" },
};

// ── Resolve the effective action ─────────────────────────────────────────────
// Backend logs "folder_edit" for file uploads inside shared folders.
// Detect this case by checking the description so we can display it correctly.
const resolveAction = (n) => {
  if (
    n.action === "folder_edit" &&
    n.description &&
    n.description.toLowerCase().includes("uploaded a file")
  ) {
    return "folder_edit_upload";
  }
  return n.action;
};

const CHIP_COLORS = {
  blue:   "bg-blue-50 text-blue-700",
  indigo: "bg-indigo-50 text-indigo-700",
  green:  "bg-green-50 text-green-700",
  red:    "bg-red-50 text-red-700",
  yellow: "bg-yellow-50 text-yellow-700",
  purple: "bg-purple-50 text-purple-700",
  gray:   "bg-gray-100 text-gray-500",
};

// ── Filter tabs config ────────────────────────────────────────────────────────
const FILTERS = [
  { label: "All",       value: "all" },
  { label: "Shares",    value: "file_share,folder_share" },
  { label: "Uploads",   value: "file_upload,folder_upload,folder_edit_upload" },
  { label: "Deletions", value: "file_delete,folder_delete" },
  { label: "Renames",   value: "file_rename,folder_rename" },
  { label: "Moves",     value: "file_move,folder_move" },
];

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");

  // Read IDs persisted in localStorage so they survive a refresh
  const [readIds, setReadIds] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem("readNotifIds") || "[]"));
    } catch {
      return new Set();
    }
  });

  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  useEffect(() => {
    if (!currentUserId) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30_000);
    return () => clearInterval(interval);
  }, [currentUserId]);

  const fetchNotifications = async () => {
    if (!currentUserId) return;
    try {
      setLoading(true);
      const res = await DataService.get(`activity/notifications/${currentUserId}`);
      if (res.data.success) setNotifications(res.data.data);
    } catch (err) {
      console.error("Error fetching notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  const markRead = (id) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      localStorage.setItem("readNotifIds", JSON.stringify([...next]));
      return next;
    });
  };

  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id ?? n.created_at);
    setReadIds((prev) => {
      const next = new Set([...prev, ...allIds]);
      localStorage.setItem("readNotifIds", JSON.stringify([...next]));
      return next;
    });
  };

  // ── Filtering ────────────────────────────────────────────────────────────────
  const filterActions = activeFilter === "all" ? null : activeFilter.split(",");
  const visibleNotifs = filterActions
    ? notifications.filter((n) => filterActions.includes(resolveAction(n)))
    : notifications;

  const unreadCount = notifications.filter(
    (n) => !readIds.has(n.id ?? n.created_at)
  ).length;

  // ── Icon ─────────────────────────────────────────────────────────────────────
  const getIcon = (action) => {
    switch (action) {
      case "file_share":         return <Share2    size={18} className="text-blue-500" />;
      case "folder_share":       return <Share2    size={18} className="text-indigo-500" />;
      case "file_upload":        return <Upload    size={18} className="text-green-500" />;
      case "folder_upload":      return <Upload    size={18} className="text-green-500" />;
      case "folder_edit_upload": return <Upload    size={18} className="text-green-500" />;
      case "file_delete":        return <FileText  size={18} className="text-red-500" />;
      case "folder_delete":      return <Folder    size={18} className="text-red-500" />;
      case "file_rename":        return <FileText  size={18} className="text-yellow-500" />;
      case "folder_rename":      return <Folder    size={18} className="text-yellow-500" />;
      case "file_move":          return <ArrowRight size={18} className="text-purple-500" />;
      case "folder_move":        return <ArrowRight size={18} className="text-purple-500" />;
      case "folder_create":      return <FolderPlus size={18} className="text-green-600" />;
      case "folder_edit":        return <FolderOpen size={18} className="text-gray-500" />;
      default:                   return <Bell      size={18} className="text-gray-500" />;
    }
  };

  // ── Icon background color ─────────────────────────────────────────────────────
  const getIconBg = (action) => {
    const color = ACTION_META[action]?.color ?? "gray";
    const map = {
      blue: "bg-blue-50", indigo: "bg-indigo-50", green: "bg-green-50",
      red: "bg-red-50", yellow: "bg-yellow-50", purple: "bg-purple-50", gray: "bg-gray-100",
    };
    return map[color] ?? "bg-gray-100";
  };

  // ── Main message line ─────────────────────────────────────────────────────────
  const renderMessage = (n) => {
    const actor = <span className="text-green-700 font-semibold">{n.actor}</span>;
    const name  = <span className="font-semibold text-gray-800">{n.entity_name}</span>;
    const action = resolveAction(n);

    switch (action) {
      case "file_share":
        return <>{actor} shared file {name} with you</>;
      case "folder_share":
        return <>{actor} shared folder {name} with you</>;
      case "file_upload":
        return <>{actor} uploaded {name}</>;
      case "folder_upload":
        return <>{actor} uploaded folder {name}</>;
      // folder_edit where someone uploaded a file into a shared folder
      case "folder_edit_upload":
        return <>{actor} uploaded a file in shared folder {name}</>;
      case "file_rename":
        return <>{actor} renamed a file → {name}</>;
      case "folder_rename":
        return <>{actor} renamed a folder → {name}</>;
      case "file_delete":
        return <>{actor} deleted file {name}</>;
      case "folder_delete":
        return <>{actor} deleted folder {name}</>;
      case "file_move":
        return <>{actor} moved file {name}</>;
      case "folder_move":
        return <>{actor} moved folder {name}</>;
      case "folder_create":
        return <>{actor} created folder {name}</>;
      case "folder_edit":
        return <>{actor} made changes in folder {name}</>;
      default:
        return <>{actor} {n.description || n.action}</>;
    }
  };

  // ── Full description from backend ─────────────────────────────────────────────
  const renderDescription = (n) => {
    if (!n.description) return null;
    return (
      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
        {n.description}
      </p>
    );
  };

  // ── Permission badge ──────────────────────────────────────────────────────────
  const renderPermBadge = (action, permission) => {
    if (!permission) return null;
    if (!["file_share", "folder_share"].includes(action)) return null;
    const isEdit = permission === "edit";
    return (
      <span
        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
          isEdit ? "bg-green-100 text-green-700" : "bg-blue-50 text-blue-600"
        }`}
      >
        {isEdit ? "Can edit" : "Can view"}
      </span>
    );
  };

  // ── Action chip ───────────────────────────────────────────────────────────────
  const renderChip = (action) => {
    const meta = ACTION_META[action];
    if (!meta) return null;
    const colorClass = CHIP_COLORS[meta.color] ?? CHIP_COLORS.gray;
    return (
      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colorClass}`}>
        {meta.label}
      </span>
    );
  };

  // ── Timestamp ─────────────────────────────────────────────────────────────────
  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const now = new Date();
    const diffMins  = Math.floor((now - d) / 60_000);
    const diffHours = Math.floor((now - d) / 3_600_000);
    const diffDays  = Math.floor((now - d) / 86_400_000);
    if (diffMins  < 1)  return "Just now";
    if (diffMins  < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays  < 7)  return `${diffDays}d ago`;
    return d.toLocaleDateString() + " " + d.toLocaleTimeString();
  };

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="p-6 bg-green-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-800">Notifications</h1>
          {/* {unreadCount > 0 && (
            <span className="bg-green-700 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {unreadCount} new
            </span>
          )} */}
        </div>

        {/* <div className="flex items-center gap-3">
          <button
            onClick={fetchNotifications}
            disabled={loading}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-green-700 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-1.5 text-sm text-green-700 font-semibold hover:underline"
            >
              <CheckCheck size={16} />
              Mark all read
            </button>
          )}
        </div> */}
      </div>

      <p className="text-gray-500 text-sm mb-4">
        Stay updated with your latest activities.
      </p>

      {/* Filter tabs */}
      {/* <div className="flex items-center gap-2 flex-wrap mb-5">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setActiveFilter(f.value)}
            className={`text-xs px-3 py-1.5 rounded-full border font-medium transition-colors ${
              activeFilter === f.value
                ? "bg-green-700 text-white border-green-700"
                : "bg-white text-gray-500 border-gray-200 hover:border-green-400 hover:text-green-700"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div> */}

      {/* Notifications list */}
      <div className="bg-white rounded-xl shadow overflow-hidden">
        {loading && notifications.length === 0 ? (
          <p className="p-6 text-gray-500 text-center">Loading…</p>
        ) : visibleNotifs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Bell size={48} className="text-gray-200 mb-3" />
            <p className="text-sm">No notifications here.</p>
          </div>
        ) : (
          visibleNotifs.map((n, i) => {
            const nId   = n.id ?? n.created_at;
            const isRead = readIds.has(nId);

            return (
              <div
                key={i}
                onClick={() => markRead(nId)}
                className={`flex items-start gap-4 px-5 py-4 border-b last:border-b-0 cursor-pointer transition-colors
                  ${isRead
                    ? "border-l-4 border-l-gray-200 bg-white hover:bg-gray-50"
                    : "border-l-4 border-l-green-500 bg-green-50/30 hover:bg-green-50"
                  }`}
              >
                {/* Icon */}
                <div
                  className={`mt-0.5 shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${getIconBg(resolveAction(n))}`}
                >
                  {getIcon(resolveAction(n))}
                </div>

                {/* Body */}
                <div className="flex-1 min-w-0">
                  {/* Main message */}
                  <p className="text-sm text-gray-800 font-medium leading-snug">
                    {renderMessage(n)}
                  </p>

                  {/* Full backend description */}
                  {renderDescription(n)}

                  {/* Meta row: time + chip + perm badge */}
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="text-xs text-gray-400">
                      {formatDate(n.created_at)}
                    </span>
                    {renderChip(resolveAction(n))}
                    {renderPermBadge(n.action, n.permission)}
                  </div>
                </div>

                {/* Unread dot */}
                {!isRead && (
                  <div className="w-2 h-2 rounded-full bg-green-500 mt-2 shrink-0" />
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}