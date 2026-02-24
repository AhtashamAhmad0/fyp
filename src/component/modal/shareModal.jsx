import { useState } from "react";

function ShareModal({ isOpen, onClose, onSend, file }) {
  const [email, setEmail] = useState("");
  const [permission, setPermission] = useState("view");

  if (!isOpen) return null;

  const handleSend = () => {
    if (!email) {
      alert("Please enter email or username");
      return;
    }

    onSend({
      fileId: file.id,
      email,
      permission,
    });

    setEmail("");
    setPermission("view");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-white w-96 rounded-xl shadow-xl p-6">
        <h2 className="text-lg font-bold mb-4">
          Share "{file?.name}"
        </h2>

        <input
          type="text"
          placeholder="Enter username or email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border px-3 py-2 rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-green-500"
        />

        <div className="mb-4">
          <label className="flex items-center gap-2 mb-2">
            <input
              type="radio"
              value="view"
              checked={permission === "view"}
              onChange={() => setPermission("view")}
            />
            Can View
          </label>

          <label className="flex items-center gap-2">
            <input
              type="radio"
              value="edit"
              checked={permission === "edit"}
              onChange={() => setPermission("edit")}
            />
            Can Edit
          </label>
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border"
          >
            Cancel
          </button>

          <button
            onClick={handleSend}
            className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

export default ShareModal;
