import { useState, useEffect } from "react";
import { Bell, Users, Share2, Folder, FileText } from "lucide-react";
import DataService from "../service/axios";
export default function Notifications() {
  const [activeTab, setActiveTab] = useState("general");
  const [notifications, setNotifications] = useState([]);
  const [teamActivity, setTeamActivity] = useState([]);
  const [loading, setLoading] = useState(false);

  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  useEffect(() => {
    fetchNotifications();
    fetchTeamActivity();
  }, []);

  const fetchNotifications = async () => {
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

  const fetchTeamActivity = async () => {
    try {
      const res = await DataService.get(`activity/team/${currentUserId}`);
      if (res.data.success) setTeamActivity(res.data.data);
    } catch (err) {
      console.error("Error fetching team activity:", err);
    }
  };

  const getIcon = (action) => {
    switch (action) {
      case "file_share": return <Share2 size={20} className="text-blue-500" />;
      case "folder_share": return <Folder size={20} className="text-green-500" />;
      case "folder_edit": return <FileText size={20} className="text-yellow-500" />;
      default: return <Bell size={20} className="text-gray-500" />;
    }
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString() + " " + d.toLocaleTimeString();
  };

  return (
    <div className="p-6 bg-green-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-4 text-gray-800">Notifications</h1>
      <p className="text-gray-700 mb-6">Stay updated with your latest activities.</p>

      {/* Tabs — unchanged */}
      <div className="flex gap-2 mb-6 border-b border-gray-300">
        <button onClick={() => setActiveTab("general")}
          className={`px-6 py-3 font-semibold transition-all ${activeTab === "general" ? "border-b-4 border-green-600 text-green-700" : "text-gray-600 hover:text-green-600"}`}>
          <div className="flex items-center gap-2"><Bell size={20} />Notifications</div>
        </button>
        <button onClick={() => setActiveTab("team")}
          className={`px-6 py-3 font-semibold transition-all ${activeTab === "team" ? "border-b-4 border-green-600 text-green-700" : "text-gray-600 hover:text-green-600"}`}>
          <div className="flex items-center gap-2"><Users size={20} />Team Activity</div>
        </button>
      </div>

      {/* General Notifications Tab */}
      {activeTab === "general" && (
        <div className="bg-white rounded-xl shadow">
          {loading ? (
            <p className="p-6 text-gray-500 text-center">Loading...</p>
          ) : notifications.length === 0 ? (
            <p className="p-6 text-gray-500 text-center">No notifications yet.</p>
          ) : (
            notifications.map((n, i) => (
              <div key={i} className={`flex items-start gap-4 px-6 py-4 border-b border-l-4 border-l-blue-500 hover:bg-green-50`}>
                <div className="mt-1">{getIcon(n.action)}</div>
                <div className="flex-1">
                  <p className="text-gray-800 font-medium">
                    <span className="text-green-700">{n.actor}</span> shared a file with you
                  </p>
                  <p className="text-sm text-gray-600">
                    File: <span className="font-semibold">{n.entity_name}</span> •
                    Permission: <span className={`font-semibold ${n.permission === "edit" ? "text-green-600" : "text-blue-600"}`}>
                      {n.permission === "edit" ? "Can Edit" : "Can View"}
                    </span>
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{formatDate(n.created_at)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Team Activity Tab */}
      {activeTab === "team" && (
        <div className="bg-white rounded-xl shadow">
          {teamActivity.length === 0 ? (
            <p className="p-6 text-gray-500 text-center">No team activity yet.</p>
          ) : (
            teamActivity.map((n, i) => (
              <div key={i} className="flex items-start gap-4 px-6 py-4 border-b border-l-4 border-l-green-500 hover:bg-green-50">
                <div className="mt-1">{getIcon(n.action)}</div>
                <div className="flex-1">
                  <p className="text-gray-800 font-medium">
                    <span className="text-green-700">{n.actor}</span> {n.description || n.action}
                  </p>
                  <p className="text-sm text-gray-600">
                    Folder: <span className="font-semibold">{n.entity_name}</span>
                  </p>
                  <p className="text-xs text-gray-400 mt-1">{formatDate(n.created_at)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}