import { useState, useEffect } from "react";
import { X, Shield, Eye, Users } from "lucide-react";
import DataService from "../../service/axios";

export default function FolderMembersModal({ isOpen, onClose, folder }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);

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
        const apiMembers = res.data.members || [];

        // ✅ Create owner object from folder data
        const ownerMember = {
          name: folder.owner_name || folder.shared_by || "Owner",
          email: folder.owner_email || "owner@email.com",
          can_edit: true,
          isOwner: true,
        };

        // ✅ Check if owner already exists in API response
        const ownerExists = apiMembers.some(
          (m) => m.email === ownerMember.email
        );

        const finalMembers = ownerExists
          ? apiMembers
          : [ownerMember, ...apiMembers];

        setMembers(finalMembers);
      }
    } catch (err) {
      console.error("Error fetching members:", err);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  // Generate consistent color from name
 const getAvatarColor = (name = "U") => {
  const colors = [
    "bg-red-500", "bg-orange-500", "bg-amber-500",
    "bg-green-500", "bg-teal-500", "bg-blue-500",
    "bg-indigo-500", "bg-purple-500", "bg-pink-500",
  ];

  // fallback if name missing
  const safe = name && name.length ? name : "User";

  // hash full string, not only first char
  let hash = 0;
  for (let i = 0; i < safe.length; i++) {
    hash += safe.charCodeAt(i);
  }

  return colors[hash % colors.length];
};

  const getInitials = (name = "") => {
  if (!name) return "U";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-white w-[420px] rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-green-700 text-white">
          <div className="flex items-center gap-2">
            <Users size={20} />
            <h2 className="text-lg font-bold">Shared Members</h2>
          </div>
          <button onClick={onClose} className="hover:bg-green-600 rounded-full p-1 transition">
            <X size={20} />
          </button>
        </div>

        {/* Folder Name Badge */}
        <div className="px-6 pt-4">
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2">
            <p className="text-xs text-gray-500 mb-0.5">Folder</p>
            <p className="text-sm font-semibold text-green-800 truncate">{folder?.name}</p>
          </div>
        </div>

        {/* Members List */}
        <div className="px-6 py-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <svg className="animate-spin h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            </div>
          ) : members.length === 0 ? (
            <p className="text-center text-gray-500 py-6 text-sm">
              No members have access to this folder yet.
            </p>
          ) : (
            <div className="space-y-3">
              {members.map((member, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100">
                  {/* Avatar */}
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-bold shrink-0 ${getAvatarColor(member.name)}`}>
                    {getInitials(member.name)}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{member.name}</p>
                    <p className="text-xs text-gray-500 truncate">{member.email}</p>
                  </div>

                  {/* Permission Badge */}
                  <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${member.isOwner
                      ? "bg-yellow-100 text-yellow-700"
                      : member.can_edit
                        ? "bg-green-100 text-green-700"
                        : "bg-blue-100 text-blue-700"
                    }`}>
                    {member.isOwner ? (
                      <>👑 Owner</>
                    ) : member.can_edit ? (
                      <><Shield size={11} /> Can Edit</>
                    ) : (
                      <><Eye size={11} /> Can View</>
                    )}
                  </div>
                </div>
              ))}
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