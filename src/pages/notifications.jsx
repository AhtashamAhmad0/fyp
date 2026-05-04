import { useState, useEffect, useRef } from "react";
import {
  Bell, Share2, Folder, FileText, Upload,
  CheckCheck, RefreshCw,
} from "lucide-react";
import DataService from "../service/axios";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  // ✅ NEW: track read IDs in localStorage so they survive a refresh
  const [readIds, setReadIds] = useState(() => {
    try {
      return new Set(JSON.parse(localStorage.getItem("readNotifIds") || "[]"));
    } catch {
      return new Set();
    }
  });

  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  // ✅ FIX: guard against null userId
  useEffect(() => {
    if (!currentUserId) return;
    fetchNotifications();

    // ✅ NEW: poll every 30 s for real-time feel
    const interval = setInterval(fetchNotifications, 30_000);
    return () => clearInterval(interval);
  }, [currentUserId]);

  const fetchNotifications = async () => {
    if (!currentUserId) return; // ✅ FIX: guard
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

  // ✅ NEW: mark a single notification as read
  const markRead = (id) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      localStorage.setItem("readNotifIds", JSON.stringify([...next]));
      return next;
    });
  };

  // ✅ NEW: mark all as read
  const markAllRead = () => {
    const allIds = notifications.map((n) => n.id ?? n.created_at);
    setReadIds((prev) => {
      const next = new Set([...prev, ...allIds]);
      localStorage.setItem("readNotifIds", JSON.stringify([...next]));
      return next;
    });
  };

  const unreadCount = notifications.filter(
    (n) => !readIds.has(n.id ?? n.created_at)
  ).length;

  // ✅ FIX + NEW: full set of action types
  const getIcon = (action) => {
    switch (action) {
      case "file_share":
        return <Share2 size={20} className="text-blue-500" />;
      case "file_delete":
        return <FileText size={20} className="text-red-500" />;
      case "file_rename":
        return <FileText size={20} className="text-yellow-500" />;
      case "file_upload":                                      // ✅ NEW
        return <Upload size={20} className="text-green-500" />;
      case "folder_delete":
        return <Folder size={20} className="text-red-500" />;
      case "folder_rename":
        return <Folder size={20} className="text-yellow-500" />;
      case "folder_share":                                     // ✅ NEW
        return <Share2 size={20} className="text-indigo-500" />;
      case "folder_create":                                    // ✅ NEW
        return <Folder size={20} className="text-green-600" />;
      default:
        return <Bell size={20} className="text-gray-500" />;
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60_000);
    const diffHours = Math.floor(diffMs / 3_600_000);
    const diffDays = Math.floor(diffMs / 86_400_000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return d.toLocaleDateString() + " " + d.toLocaleTimeString();
  };

  // ✅ FIX + NEW: all action types handled
  const renderMessage = (n) => {
    switch (n.action) {
      case "file_share":
        return (
          <div>
            <span className="text-green-700 font-semibold">{n.actor}</span> shared a file
            <div className="text-sm text-gray-600 mt-0.5">
              File: <span className="font-semibold">{n.entity_name}</span>
            </div>
          </div>
        );
      case "file_rename":
        return (
          <div>
            <span className="text-green-700 font-semibold">{n.actor}</span> renamed a file
            <div className="text-sm text-gray-600 mt-0.5">
              File: <span className="font-semibold">{n.entity_name}</span>
            </div>
          </div>
        );
      case "file_delete":
        return (
          <div>
            <span className="text-green-700 font-semibold">{n.actor}</span> deleted a file
            <div className="text-sm text-gray-600 mt-0.5">
              File: <span className="font-semibold">{n.entity_name}</span>
            </div>
          </div>
        );
      case "file_upload": // ✅ NEW
        return (
          <div>
            <span className="text-green-700 font-semibold">{n.actor}</span> uploaded a file
            <div className="text-sm text-gray-600 mt-0.5">
              File: <span className="font-semibold">{n.entity_name}</span>
            </div>
          </div>
        );
      case "folder_rename":
        return (
          <div>
            <span className="text-green-700 font-semibold">{n.actor}</span> renamed a folder
            <div className="text-sm text-gray-600 mt-0.5">
              Folder: <span className="font-semibold">{n.entity_name}</span>
            </div>
          </div>
        );
      case "folder_delete":
        return (
          <div>
            <span className="text-green-700 font-semibold">{n.actor}</span> deleted a folder
            <div className="text-sm text-gray-600 mt-0.5">
              Folder: <span className="font-semibold">{n.entity_name}</span>
            </div>
          </div>
        );
      case "folder_share": // ✅ NEW
        return (
          <div>
            <span className="text-green-700 font-semibold">{n.actor}</span> shared a folder with you
            <div className="text-sm text-gray-600 mt-0.5">
              Folder: <span className="font-semibold">{n.entity_name}</span>
            </div>
          </div>
        );
      case "folder_create": // ✅ NEW
        return (
          <div>
            <span className="text-green-700 font-semibold">{n.actor}</span> created a new folder
            <div className="text-sm text-gray-600 mt-0.5">
              Folder: <span className="font-semibold">{n.entity_name}</span>
            </div>
          </div>
        );
      default:
        return (
          <div>
            <span className="text-green-700 font-semibold">{n.actor}</span>{" "}
            {n.description || n.action}
          </div>
        );
    }
  };

  return (
    <div className="p-6 bg-green-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-800">Notifications</h1>
          {unreadCount > 0 && (
            <span className="bg-green-700 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {unreadCount} new
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* ✅ NEW: refresh button */}
          <button
            onClick={fetchNotifications}
            disabled={loading}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-green-700 transition-colors"
          >
            <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>

          {/* ✅ NEW: mark all read */}
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-1.5 text-sm text-green-700 font-semibold hover:underline"
            >
              <CheckCheck size={16} />
              Mark all read
            </button>
          )}
        </div>
      </div>

      <p className="text-gray-500 text-sm mb-6">
        Stay updated with your latest activities.
      </p>

      <div className="bg-white rounded-xl shadow">
        {loading && notifications.length === 0 ? (
          <p className="p-6 text-gray-500 text-center">Loading…</p>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-gray-400">
            <Bell size={48} className="text-gray-200 mb-3" />
            <p className="text-sm">No notifications yet.</p>
          </div>
        ) : (
          notifications.map((n, i) => {
            const nId = n.id ?? n.created_at;
            const isRead = readIds.has(nId);
            return (
              <div
                key={i}
                onClick={() => markRead(nId)}
                className={`flex items-start gap-4 px-6 py-4 border-b cursor-pointer transition-colors
                  ${isRead
                    ? "border-l-4 border-l-gray-200 bg-white hover:bg-gray-50"
                    : "border-l-4 border-l-green-500 bg-green-50/30 hover:bg-green-50"
                  }`}
              >
                <div className="mt-1 shrink-0">{getIcon(n.action)}</div>

                <div className="flex-1">
                  <p className="text-gray-800 font-medium">{renderMessage(n)}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatDate(n.created_at)}</p>
                </div>

                {/* ✅ NEW: unread dot */}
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