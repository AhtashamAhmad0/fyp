import { useState, useEffect } from "react";
import { X, Shield, Eye, Users, Crown } from "lucide-react";
import DataService from "../../service/axios";

export default function FolderMembersModal({
  isOpen,
  onClose,
  folder,
}) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);

  // ✅ Current logged-in user
  const currentUser = JSON.parse(localStorage.getItem("user"));

  useEffect(() => {
    if (isOpen && folder?.folder_id) {
      fetchMembers();
    }
  }, [isOpen, folder]);

  const fetchMembers = async () => {
    try {
      setLoading(true);

      const res = await DataService.get(
        `share-folder/members/${folder.folder_id}`
      );

      if (res.data.success) {
        setMembers(res.data.members || []);
      }
    } catch (err) {
      console.error("Error fetching members:", err);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Current logged-in member inside this folder
  const currentMember = members.find(
    (m) => m.user_id === currentUser?.user_id
  );

  // ✅ Only owner OR edit-access users can manage
  const canManageMembers =
    currentMember?.role === "Owner" ||
    currentMember?.can_edit === true;

  // ✅ Change access
  const handleAccessChange = async (member, access) => {
    try {
      await DataService.put("share-folder/folder-access", {
        folder_id: folder.folder_id,
        shared_to: member.user_id,
        access,
      });

      fetchMembers();
    } catch (err) {
      console.error("Error updating access:", err);
    }
  };

  // ✅ Remove access
  const handleRemoveAccess = async (member) => {
    const confirmRemove = window.confirm(
      `Remove ${getFullName(member)} access from this folder?`
    );

    if (!confirmRemove) return;

    try {
      await DataService.delete(
        `share-folder/remove-folder-access/${folder.folder_id}/${member.user_id}`
      );

      fetchMembers();
    } catch (err) {
      console.error("Error removing access:", err);
    }
  };

  if (!isOpen) return null;

  // ✅ Full name
  const getFullName = (member) =>
    `${member.first_name || ""} ${member.last_name || ""}`.trim() ||
    "Unknown";

  // ✅ Avatar color
  const getAvatarColor = (name = "") => {
    const colors = [
      "bg-red-500",
      "bg-orange-500",
      "bg-amber-500",
      "bg-lime-500",
      "bg-green-500",
      "bg-teal-500",
      "bg-cyan-500",
      "bg-blue-500",
      "bg-indigo-500",
      "bg-violet-500",
      "bg-purple-500",
      "bg-pink-500",
      "bg-rose-500",
      "bg-emerald-500",
      "bg-sky-500",
    ];

    const safe = name?.trim() || "User";

    let hash = 5381;

    for (let i = 0; i < safe.length; i++) {
      hash = (hash * 33) ^ safe.charCodeAt(i);
    }

    return colors[Math.abs(hash) % colors.length];
  };

  // ✅ Initials
  const getInitials = (name = "") => {
    const safe = name?.trim();

    if (!safe) return "U";

    return safe
      .split(" ")
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-white w-[450px] rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-green-700 text-white">
          <div className="flex items-center gap-2">
            <Users size={20} />
            <h2 className="text-lg font-bold">
              Shared Members
            </h2>
          </div>

          <button
            onClick={onClose}
            className="hover:bg-green-600 rounded-full p-1 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* Folder Name */}
        <div className="px-6 pt-4">
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2">
            <p className="text-xs text-gray-500 mb-0.5">
              Folder
            </p>

            <p className="text-sm font-semibold text-green-800 truncate">
              {folder?.name}
            </p>
          </div>
        </div>

        {/* Members */}
        <div className="px-6 py-4 max-h-[420px] overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-8">
              <svg
                className="animate-spin h-6 w-6 text-green-600"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />

                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v8z"
                />
              </svg>
            </div>
          ) : members.length === 0 ? (
            <p className="text-center text-gray-500 py-6 text-sm">
              No members have access to this folder yet.
            </p>
          ) : (
            <div className="space-y-3">
              {members.map((member, i) => {
                const fullName = getFullName(member);

                const isOwner =
                  member.role === "Owner";

                // ✅ Cannot manage owner
                // ✅ Cannot manage yourself
                const canManageThisMember =
                  canManageMembers &&
                  !isOwner &&
                  member.user_id !== currentUser?.user_id;

                return (
                  <div
                    key={i}
                    className={`p-3 rounded-xl border ${
                      isOwner
                        ? "bg-yellow-50 border-yellow-200"
                        : "bg-gray-50 border-gray-100"
                    }`}
                  >
                    {/* Top Row */}
                    <div className="flex items-center gap-3">
                      {/* Avatar */}
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0 ${getAvatarColor(
                          fullName
                        )}`}
                      >
                        {getInitials(fullName)}
                      </div>

                      {/* User Info */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">
                          {fullName}
                        </p>

                        <p className="text-xs text-gray-500 truncate">
                          {member.email}
                        </p>
                      </div>

                      {/* Permission Badge */}
                      {isOwner ? (
                        <div className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold shrink-0 bg-yellow-100 text-yellow-700">
                          <Crown size={11} />
                          Owner
                        </div>
                      ) : member.can_edit ? (
                        <div className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold shrink-0 bg-green-100 text-green-700">
                          <Shield size={11} />
                          Can Edit
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold shrink-0 bg-blue-100 text-blue-700">
                          <Eye size={11} />
                          Can View
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {canManageThisMember && (
                      <div className="flex items-center justify-end gap-2 mt-3">
                        
                        {/* Access Dropdown */}
                        <select
                          value={
                            member.can_edit
                              ? "edit"
                              : "view"
                          }
                          onChange={(e) =>
                            handleAccessChange(
                              member,
                              e.target.value
                            )
                          }
                          className="border rounded-lg px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-green-500"
                        >
                          <option value="view">
                            Can View
                          </option>

                          <option value="edit">
                            Can Edit
                          </option>
                        </select>

                        {/* Remove Button */}
                        <button
                          onClick={() =>
                            handleRemoveAccess(member)
                          }
                          className="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-medium transition"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-green-700 text-white hover:bg-green-600 text-sm font-semibold transition"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}