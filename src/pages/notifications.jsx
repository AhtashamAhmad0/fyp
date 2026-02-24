import { useState } from "react";
import { Bell, Users, FileText, Folder, Share2, Star, Download } from "lucide-react";

export default function Notifications() {
  const [activeTab, setActiveTab] = useState("general"); // "general" or "team"

  // Dummy General Notifications
  const generalNotifications = [
  
    {
      id: 2,
      message: "  Welcome to dropbox! Get started by uploading your first file.",
      type: "info",
      time: "5 hours ago",
      icon: <Bell size={18} />,
    },
    {
      id: 4,
      message: "Your storage is almost full. Consider upgrading your plan.",
      type: "warning",
      time: "2 days ago",
      icon: <Bell size={18} />,
    },
    {
      id: 5,
      message: "System maintenance scheduled for tonight at 2 AM.",
      type: "info",
      time: "3 days ago",
      icon: <Bell size={18} />,
    },
  ];

  // Dummy Team Activity Notifications with Muslim names
  const teamNotifications = [
    {
      id: 1,
      userName: "Hammad Arshad",
      action: "shared a file",
      itemName: "Project_Proposal.pdf",
      itemType: "file",
      permission: "edit",
      time: "15 minutes ago",
      icon: <Share2 size={18} />,
    },
  
    {
      id: 2,
      userName: "Hammad Arshad",
      action: "downloaded your file",
      itemName: "Invoice_December.xlsx",
      itemType: "file",
      time: "3 hours ago",
      icon: <Download size={18} />,
    },
    {
      id: 4,
      userName: "Ahtasham Ahmed",
      action: "shared a file",
      itemName: "Design_Guidelines.docx",
      itemType: "file",
      permission: "edit",
      time: "4 hours ago",
      icon: <Share2 size={18} />,
    },
   
 
    {
      id: 8,
      userName: "Zeeshan",
      action: "shared a folder",
      itemName: "Team Resources",
      itemType: "folder",
      permission: "edit",
      time: "1 day ago",
      icon: <Share2 size={18} />,
    },

    {
      id: 11,
      userName: "Malika Fatima",
      action: "starred your file",
      itemName: "Annual_Summary.pdf",
      itemType: "file",
      time: "2 days ago",
      icon: <Star size={18} />,
    },

  ];

  // Get border color based on notification type
  const getBorderColor = (type) => {
    switch (type) {
      case "success":
        return "border-green-600";
      case "info":
        return "border-blue-600";
      case "warning":
        return "border-yellow-600";
      case "error":
        return "border-red-600";
      default:
        return "border-gray-600";
    }
  };

  return (
    <div className="p-6 bg-green-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-4 text-gray-800">Notifications</h1>
      <p className="text-gray-700 mb-6">Stay updated with your latest activities.</p>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-300">
        <button
          onClick={() => setActiveTab("general")}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === "general"
              ? "border-b-4 border-green-600 text-green-700"
              : "text-gray-600 hover:text-green-600"
          }`}
        >
          <div className="flex items-center gap-2">
            <Bell size={20} />
            Notifications
          </div>
        </button>
        <button
          onClick={() => setActiveTab("team")}
          className={`px-6 py-3 font-semibold transition-all ${
            activeTab === "team"
              ? "border-b-4 border-green-600 text-green-700"
              : "text-gray-600 hover:text-green-600"
          }`}
        >
          <div className="flex items-center gap-2">
            <Users size={20} />
            Team Activity
          </div>
        </button>
      </div>

      {/* General Notifications */}
      {activeTab === "general" && (
        <div className="space-y-3">
          {generalNotifications.length > 0 ? (
            generalNotifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 bg-white rounded-lg shadow border-l-4 ${getBorderColor(
                  notification.type
                )} hover:shadow-md transition-shadow`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1 text-gray-600">{notification.icon}</div>
                  <div className="flex-1">
                    <p className="text-gray-800">{notification.message}</p>
                    <p className="text-xs text-gray-500 mt-1">{notification.time}</p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 bg-white rounded-lg shadow text-center text-gray-500">
              No general notifications yet.
            </div>
          )}
        </div>
      )}

      {/* Team Activity Notifications */}
      {activeTab === "team" && (
        <div className="space-y-3">
          {teamNotifications.length > 0 ? (
            teamNotifications.map((notification) => (
              <div
                key={notification.id}
                className="p-4 bg-white rounded-lg shadow border-l-4 border-green-600 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1 text-green-600">{notification.icon}</div>
                  <div className="flex-1">
                    <p className="text-gray-800">
                      <strong className="text-green-700">{notification.userName}</strong>{" "}
                      {notification.action}{" "}
                      <strong>"{notification.itemName}"</strong>
                      {notification.permission && (
                        <span className="text-sm text-gray-600">
                          {" "}
                          with{" "}
                          <span
                            className={`font-semibold ${
                              notification.permission === "edit"
                                ? "text-blue-600"
                                : "text-gray-600"
                            }`}
                          >
                            {notification.permission}
                          </span>{" "}
                          permission
                        </span>
                      )}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      {notification.itemType === "folder" ? (
                        <Folder size={16} className="text-green-600" />
                      ) : (
                        <FileText size={16} className="text-gray-600" />
                      )}
                      <p className="text-xs text-gray-500">{notification.time}</p>
                    </div>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="p-6 bg-white rounded-lg shadow text-center text-gray-500">
              No team activity yet.
            </div>
          )}
        </div>
      )}
    </div>
  );
}