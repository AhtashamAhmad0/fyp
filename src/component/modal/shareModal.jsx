import { useState } from "react";
import { X, Share2, Eye, Edit3, Check, Folder } from "lucide-react";
import DataService from "../../service/axios";

function ShareModal({ isOpen, onClose, onSend, file }) {
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState("view");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const user = JSON.parse(localStorage.getItem("user"));
  const currentUserId = user?.user_id;

  if (!isOpen) return null;

  // Detect whether we're sharing a folder or a file
  const isFolder = file?.type === "folder";

  const handleSend = async () => {
    if (!email.trim()) {
      setError("Please enter an email or username");
      return;
    }

    try {
      setLoading(true);
      setError("");

      // STEP 1: Find recipient user_id by email
      let recipientId = null;
      try {
        const userRes = await DataService.get(
          `auth/find-by-email?email=${encodeURIComponent(email.trim())}`
        );

        if (userRes.data.success && userRes.data.user_id) {
          recipientId = userRes.data.user_id;
        } else {
          setError("User not found. Please check the email address.");
          return;
        }
      } catch (userErr) {
        console.error("User lookup error:", userErr);
        setError("User not found. Please check the email address.");
        return;
      }

      // STEP 2: Share — different endpoint for file vs folder
      let response;

      if (isFolder) {
        // Folder share → POST api/share-folder/folder
        const payload = {
          folder_id: file.folder_id,
          shared_by: parseInt(currentUserId),
          shared_to: recipientId,
          can_view: true,
          can_edit: permission === "edit",
        };

        console.log("Folder share payload:", payload);
        response = await DataService.post("share-folder/folder", payload);
      } else {
        // File share → POST api/share/share-user
        const payload = {
          file_id: file.file_id,
          shared_by: parseInt(currentUserId),
          shared_to: recipientId,
          can_view: true,
          can_edit: permission === "edit",
        };

        console.log("File share payload:", payload);
        response = await DataService.post("share/share-user", payload);
      }

      if (response.data.success) {
        setSuccess(true);
        onSend({ fileId: file.id, email: email.trim(), permission });

        setTimeout(() => {
          setEmail("");
          setPermission("view");
          setSuccess(false);
          onClose();
        }, 1200);
      } else {
        setError(response.data.message || `Failed to share ${isFolder ? "folder" : "file"}`);
      }
    } catch (err) {
      console.error("Share error:", err);

      if (err?.response?.status === 409) {
        setError(`${isFolder ? "Folder" : "File"} already shared with this user.`);
      } else {
        setError(
          err?.response?.data?.message || "Failed to share. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setEmail("");
    setPermission("view");
    setError("");
    setSuccess(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-white w-[420px] rounded-2xl shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-green-700 text-white">
          <div className="flex items-center gap-2">
            {isFolder ? <Folder size={20} /> : <Share2 size={20} />}
            <h2 className="text-lg font-bold">
              Share {isFolder ? "Folder" : "File"}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="hover:bg-green-600 rounded-full p-1 transition"
          >
            <X size={20} />
          </button>
        </div>

        {/* File / Folder Name Badge */}
        <div className="px-6 pt-4">
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2 flex items-center gap-2">
            {isFolder
              ? <Folder size={16} className="text-green-600 shrink-0" />
              : <Share2 size={16} className="text-green-600 shrink-0" />
            }
            <span className="text-sm font-medium text-green-800 truncate">
              {file?.name}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">

          {/* Email Input */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Recipient Email
            </label>
            <input
              type="text"
              placeholder="e.g. john@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              className="w-full border border-gray-300 px-4 py-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 text-sm"
            />
          </div>

          {/* Permission Selector */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Permission
            </label>
            <div className="grid grid-cols-2 gap-3">

              {/* View Option */}
              <button
                onClick={() => setPermission("view")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left ${
                  permission === "view"
                    ? "border-green-600 bg-green-50"
                    : "border-gray-200 hover:border-green-300"
                }`}
              >
                <div className={`p-1.5 rounded-full ${permission === "view" ? "bg-green-600" : "bg-gray-200"}`}>
                  <Eye size={14} className={permission === "view" ? "text-white" : "text-gray-500"} />
                </div>
                <div>
                  <p className={`text-sm font-semibold ${permission === "view" ? "text-green-700" : "text-gray-700"}`}>
                    Can View
                  </p>
                  <p className="text-xs text-gray-400">Read only</p>
                </div>
              </button>

              {/* Edit Option */}
              <button
                onClick={() => setPermission("edit")}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all text-left ${
                  permission === "edit"
                    ? "border-green-600 bg-green-50"
                    : "border-gray-200 hover:border-green-300"
                }`}
              >
                <div className={`p-1.5 rounded-full ${permission === "edit" ? "bg-green-600" : "bg-gray-200"}`}>
                  <Edit3 size={14} className={permission === "edit" ? "text-white" : "text-gray-500"} />
                </div>
                <div>
                  <p className={`text-sm font-semibold ${permission === "edit" ? "text-green-700" : "text-gray-700"}`}>
                    Can Edit
                  </p>
                  <p className="text-xs text-gray-400">Full access</p>
                </div>
              </button>

            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2 rounded-lg">
              {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="bg-green-50 border border-green-200 text-green-700 text-sm px-4 py-2 rounded-lg flex items-center gap-2">
              <Check size={16} />
              {isFolder ? "Folder" : "File"} shared successfully!
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 bg-gray-50 border-t">
          <button
            onClick={handleClose}
            className="px-5 py-2 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 text-sm font-medium transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={loading || success}
            className="px-5 py-2 rounded-lg bg-green-700 text-white hover:bg-green-600 text-sm font-semibold transition disabled:opacity-60 flex items-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Sharing...
              </>
            ) : success ? (
              <>
                <Check size={16} />
                Shared!
              </>
            ) : (
              <>
                {isFolder ? <Folder size={16} /> : <Share2 size={16} />}
                Share {isFolder ? "Folder" : "File"}
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}

export default ShareModal;