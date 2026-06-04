import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  User, Monitor, Smartphone, LogOut,
  Trash2, HardDrive, Edit3, X, Eye, EyeOff, KeyRound,
} from "lucide-react";
import axios from "../service/axios";

export default function Account() {
  const navigate = useNavigate();

  const [user, setUser] = useState({
    id: null, first_name: "", last_name: "", email: "",
  });
  const [deviceCount, setDeviceCount] = useState(0);
  const [storage, setStorage] = useState({
    used_bytes: 0, total_bytes: 2147483648, percentage: 0,
  });
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [devices, setDevices] = useState([]);

  // ✅ NEW: Edit profile modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({ first_name: "", last_name: "" });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  // ✅ NEW: Change password modal
  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [pwForm, setPwForm] = useState({
    current_password: "", new_password: "", confirm_password: "",
  });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState("");
  const [pwSuccess, setPwSuccess] = useState(false);
  const [showPw, setShowPw] = useState({ current: false, new: false, confirm: false });

  // ✅ NEW: Delete account modal
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  // feedback
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser?.user_id) {
      setUser({
        id: storedUser.user_id,
        first_name: storedUser.first_name || "",
        last_name: storedUser.last_name || "",
        email: storedUser.email || "",
      });
      setEditForm({
        first_name: storedUser.first_name || "",
        last_name: storedUser.last_name || "",
      });
      fetchDeviceData(storedUser.user_id);
      fetchStorageData(storedUser.user_id);
    } else {
      navigate("/signin");
    }
  }, [navigate]);

  const fetchStorageData = async (userId) => {
    try {
      const res = await axios.get(`/files/storage/${userId}`);
      if (res.data.success) {
        const used = res.data.used_bytes;
        const total = res.data.total_bytes;
        setStorage({
          used_bytes: used,
          total_bytes: total,
          percentage: ((used / total) * 100).toFixed(1),
        });
      }
    } catch { console.error("Error fetching storage info"); }
  };

  const formatSize = (bytes) => {
    if (!bytes || bytes === 0) return "0 MB";
    const mb = bytes / (1024 * 1024);
    if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
    return `${mb.toFixed(1)} MB`;
  };

  const fetchDeviceData = async (userId) => {
    try {
      const res = await axios.get(`/devices/${userId}`);
      if (res.data.success) {
        setDeviceCount(res.data.devices.length);
        setDevices(res.data.devices);
      }
    } catch { console.error("Error fetching devices"); }
  };

  const removeDevice = async (deviceId) => {
    try {
      const res = await axios.delete(`/devices/remove/${deviceId}`);
      if (res.data.success) fetchDeviceData(user.id);
    } catch { console.error("Failed to remove device"); }
  };

  const handleSignOut = () => {
    localStorage.removeItem("user");
    navigate("/signin");
  };

  // ✅ NEW: Edit profile submit
  const handleEditProfile = async () => {
    if (!editForm.first_name.trim()) {
      setEditError("First name is required.");
      return;
    }

    try {
      setEditLoading(true);
      setEditError("");

      const res = await axios.put(`/auth/update/${user.id}`, {
        first_name: editForm.first_name.trim(),
        last_name: editForm.last_name.trim(),
      });

      if (res.data.success) {
        // ✅ Update localStorage user
        const stored = JSON.parse(localStorage.getItem("user"));
        const updatedUser = {
          ...stored,
          first_name: editForm.first_name.trim(),
          last_name: editForm.last_name.trim(),
        };

        localStorage.setItem("user", JSON.stringify(updatedUser));

        // ✅ Update UI immediately
        setUser((prev) => ({
          ...prev,
          first_name: updatedUser.first_name,
          last_name: updatedUser.last_name,
        }));

        setEditModalOpen(false);
      } else {
        setEditError(res.data.message || "Update failed.");
      }
    } catch (err) {
      setEditError("Server error. Please try again.");
    } finally {
      setEditLoading(false);
    }
  };

  // ✅ NEW: Change password submit
  const handleChangePassword = async () => {
    setPwError("");
    setPwSuccess(false);
    if (!pwForm.current_password || !pwForm.new_password || !pwForm.confirm_password) {
      setPwError("All fields are required.");
      return;
    }
    if (pwForm.new_password !== pwForm.confirm_password) {
      setPwError("New passwords do not match.");
      return;
    }
    if (pwForm.new_password.length < 6) {
      setPwError("Password must be at least 6 characters.");
      return;
    }
    setPwLoading(true);
    try {
      const res = await axios.put(`/auth/change-password/${user.id}`, {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      if (res.data.success) {
        setPwSuccess(true);
        setPwForm({ current_password: "", new_password: "", confirm_password: "" });
        setTimeout(() => { setPwModalOpen(false); setPwSuccess(false); }, 1500);
      } else {
        setPwError(res.data.message || "Password change failed.");
      }
    } catch {
      setPwError("Failed to change password. Please try again.");
    } finally {
      setPwLoading(false);
    }
  };
  const handleSubmitFeedback = async () => {
    if (!feedbackText.trim()) {
      setFeedbackMessage("Feedback cannot be empty.");
      return;
    }

    setFeedbackLoading(true);
    setFeedbackMessage("");

    try {
      const res = await axios.post(`auth/feedback/create`, {
        user_id: user.id,
        message: feedbackText.trim(),
      });

      if (res.data.success) {
        setFeedbackText("");
        setFeedbackMessage("Thanks for your feedback!");
        setTimeout(() => {
          setFeedbackModalOpen(false);
          setFeedbackMessage("");
        }, 1200);
      } else {
        setFeedbackMessage(res.data.message || "Failed to send feedback.");
      }
    } catch {
      setFeedbackMessage("Server error. Try again.");
    } finally {
      setFeedbackLoading(false);
    }
  };

  // ✅ NEW: Clear cache
  const handleClearCache = () => {
    // Clear browser cache keys related to this app
    const keysToKeep = ["user"];
    Object.keys(localStorage)
      .filter((k) => !keysToKeep.includes(k))
      .forEach((k) => localStorage.removeItem(k));
    Object.keys(sessionStorage).forEach((k) => sessionStorage.removeItem(k));
    alert("Cache cleared successfully.");
  };

  // ✅ NEW: Delete account confirm
  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== "DELETE") return;
    setDeleteLoading(true);
    try {
      const res = await axios.delete(`/users/delete/${user.id}`);
      if (res.data.success) {
        localStorage.removeItem("user");
        navigate("/signin");
      } else {
        alert(res.data.message || "Failed to delete account.");
      }
    } catch {
      alert("Failed to delete account. Please try again.");
    } finally {
      setDeleteLoading(false);
    }
  };

  const strokeDashoffset = 440 - (440 * parseFloat(storage.percentage)) / 100;

  return (
    <div className="min-h-screen bg-[#f9fafb] font-sans text-gray-900">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* LEFT SIDEBAR */}
          <div className="lg:col-span-4 space-y-6">
            {/* Profile Card */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex flex-col items-center text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-[#064016]" />
              <div className="relative group mb-4">
                <div className="w-28 h-28 bg-gray-50 border-2 border-[#064016] rounded-full flex items-center justify-center overflow-hidden">
                  <User size={70} className="text-[#064016] translate-y-2" />
                </div>
                {/* ✅ FIX: Edit button now opens modal */}
                {/* <button
                  onClick={() => { setEditModalOpen(true); setEditError(""); }}
                  className="absolute bottom-1 right-1 bg-white p-2 rounded-full shadow-md border border-gray-200 text-gray-600 hover:text-[#064016] transition-colors"
                  title="Edit profile"
                >
                  <Edit3 size={16} />
                </button> */}
              </div>
              <h2 className="text-2xl font-bold">{user.first_name} {user.last_name}</h2>
              <p className="text-gray-500 mb-4">{user.email}</p>

              {/* ✅ NEW: Change password button */}
              {/* <button
                onClick={() => { setPwModalOpen(true); setPwError(""); setPwSuccess(false); }}
                className="flex items-center gap-2 text-sm font-semibold text-[#064016] bg-green-50 hover:bg-green-100 px-4 py-2 rounded-full transition-colors"
              >
                <KeyRound size={15} /> Change Password
              </button> */}
            </section>

            {/* Storage Card */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                <HardDrive size={16} /> Storage
              </h3>
              <div className="flex flex-col items-center">
                <div className="relative w-40 h-40 flex items-center justify-center mb-4">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="80" cy="80" r="70" stroke="#f3f4f6" strokeWidth="12" fill="transparent" />
                    <circle
                      cx="80" cy="80" r="70"
                      stroke="#f97316"
                      strokeWidth="12"
                      fill="transparent"
                      strokeDasharray="440"
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      className="transition-all duration-1000 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-gray-800">{storage.percentage}%</span>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">Capacity</span>
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-orange-500">
                    {formatSize(storage.used_bytes)}
                    <span className="text-gray-300 font-light mx-1">/</span>
                    <span className="text-gray-400 font-medium text-base">{formatSize(storage.total_bytes)}</span>
                  </p>
                  {/* ✅ FIX: Clear Cache button now works */}
                  <button
                    onClick={handleClearCache}
                    className="mt-4 text-xs font-bold text-[#064016] bg-green-50/50 hover:bg-green-50 px-4 py-2 rounded-full transition-colors"
                  >
                    {/* Clear Cache */}
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT CONTENT */}
          <div className="lg:col-span-8 space-y-6">
            {/* Devices Card */}
            {/* <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-6">
              <div className="flex gap-6 items-center">
                <div className="flex -space-x-4">
                  <div className="bg-gray-50 p-4 rounded-2xl border-4 border-white shadow-sm">
                    <Smartphone size={32} className="text-gray-700" />
                  </div>
                  <div className="bg-gray-50 p-4 rounded-2xl border-4 border-white shadow-sm">
                    <Monitor size={32} className="text-gray-700" />
                  </div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-800">{deviceCount} Connected Devices</h3>
                  <p className="text-sm text-gray-500">
                    Manage which browsers and devices can access your files.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsDeviceModalOpen(true)}
                className="w-full sm:w-auto px-8 py-3 bg-[#333] text-white rounded-2xl font-bold hover:bg-black transition-all active:scale-95 shadow-lg shadow-gray-200"
              >
                Manage
              </button>
            </div> */}

            {/* Account Details */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              {/* <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden mt-6">
                <div className="p-8 border-b border-gray-50">
                  <h3 className="text-lg font-bold text-gray-800 tracking-tight">
                    Feedback
                  </h3>
                </div>

                <div className="px-8 pb-8">
                  <p className="text-sm text-gray-500 mb-4">
                    Share your thoughts or report a problem.
                  </p>

                  <textarea
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder="Write your feedback..."
                    className="w-full h-28 p-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-300"
                  />

                  {feedbackMessage && (
                    <p className="text-sm mt-2 text-green-600 font-medium">
                      {feedbackMessage}
                    </p>
                  )}

                  <button
                    onClick={handleSubmitFeedback}
                    disabled={feedbackLoading}
                    className="mt-4 px-6 py-2.5 bg-[#064016] text-white rounded-xl font-bold hover:bg-green-900 disabled:opacity-50"
                  >
                    {feedbackLoading ? "Sending..." : "Send Feedback"}
                  </button>
                </div>
              </div> */}
              <div className="p-8 border-b border-gray-50">
                <h3 className="text-lg font-bold text-gray-800 tracking-tight">Personal Details</h3>
              </div>
              <div className="px-8 pb-8 divide-y divide-gray-50">
                <div className="py-5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <span className="text-gray-400 text-sm font-medium">First Name</span>
                  <span className="text-gray-800 font-bold">{user.first_name}</span>
                </div>
                <div className="py-5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <span className="text-gray-400 text-sm font-medium">Last Name</span>
                  <span className="text-gray-800 font-bold">{user.last_name || "—"}</span>
                </div>
                <div className="py-5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <span className="text-gray-400 text-sm font-medium">Email Address</span>
                  <span className="text-gray-800 font-bold">{user.email}</span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* <button
                onClick={() => navigate("/dashboard/recovery")}
                className="flex items-center justify-center gap-3 py-4 border-2 border-orange-100 text-orange-600 rounded-2xl font-bold hover:bg-orange-50 transition-all active:scale-[0.98]"
              >
                <Trash2 size={20} />
                Trash
              </button> */}

              <button
                onClick={handleSignOut}
                className="flex items-center justify-center gap-3 py-4 border-2 border-red-50 text-red-500 rounded-2xl font-bold hover:bg-red-50 transition-all active:scale-[0.98]"
              >
                <LogOut size={20} /> Sign out
              </button>

              <button
                onClick={() => { setDeleteModalOpen(true); setDeleteConfirmText(""); }}
                className="flex items-center justify-center gap-3 py-4 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition-all active:scale-[0.98]"
              >
                <Trash2 size={20} /> Delete Account
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* ── Device Modal ──────────────────────────────────── */}
      {isDeviceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Connected Devices</h2>
              <button
                onClick={() => setIsDeviceModalOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-full text-gray-400"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3">
              {devices.length === 0 && (
                <p className="text-center text-gray-400 text-sm py-6">No devices found.</p>
              )}
              {devices.map((device) => (
                <div
                  key={device.Id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100"
                >
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-white rounded-xl shadow-sm">
                      {device.DeviceType === "Mobile"
                        ? <Smartphone size={20} className="text-gray-600" />
                        : <Monitor size={20} className="text-gray-600" />
                      }
                    </div>
                    <div>
                      <p className="font-bold text-gray-800 text-sm">{device.DeviceName}</p>
                      <p className="text-[10px] text-gray-400 font-medium tracking-wider">
                        {device.IPAddress}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => removeDevice(device.Id)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-gray-50 flex justify-end">
              <button
                onClick={() => setIsDeviceModalOpen(false)}
                className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold text-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ NEW: Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Edit Profile</h2>
              <button onClick={() => setEditModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full text-gray-400">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">First Name</label>
                <input
                  type="text"
                  value={editForm.first_name}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, first_name: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-300 text-gray-800"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Last Name</label>
                <input
                  type="text"
                  value={editForm.last_name}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, last_name: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-300 text-gray-800"
                />
              </div>
              {editError && <p className="text-sm text-red-500">{editError}</p>}
            </div>
            <div className="p-6 border-t border-gray-50 flex justify-end gap-3">
              <button onClick={() => setEditModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium text-sm">
                Cancel
              </button>
              <button
                onClick={handleEditProfile}
                disabled={editLoading}
                className="px-5 py-2.5 bg-[#064016] text-white rounded-xl font-bold text-sm hover:bg-green-900 disabled:opacity-60"
              >
                {editLoading ? "Saving…" : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ NEW: Change Password Modal */}
      {pwModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Change Password</h2>
              <button onClick={() => setPwModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full text-gray-400">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {["current_password", "new_password", "confirm_password"].map((field) => {
                const labels = {
                  current_password: "Current Password",
                  new_password: "New Password",
                  confirm_password: "Confirm New Password",
                };
                const showKey = field.replace("_password", "").replace("current", "current");
                return (
                  <div key={field}>
                    <label className="block text-sm font-medium text-gray-600 mb-1">
                      {labels[field]}
                    </label>
                    <div className="relative">
                      <input
                        type={showPw[showKey.split("_")[0]] ? "text" : "password"}
                        value={pwForm[field]}
                        onChange={(e) => setPwForm((prev) => ({ ...prev, [field]: e.target.value }))}
                        className="w-full px-4 py-2.5 pr-10 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-green-300 text-gray-800"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPw((prev) => ({
                            ...prev,
                            [showKey.split("_")[0]]: !prev[showKey.split("_")[0]],
                          }))
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPw[showKey.split("_")[0]] ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                );
              })}
              {pwError && <p className="text-sm text-red-500">{pwError}</p>}
              {pwSuccess && <p className="text-sm text-green-600 font-semibold">Password changed successfully!</p>}
            </div>
            <div className="p-6 border-t border-gray-50 flex justify-end gap-3">
              <button onClick={() => setPwModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium text-sm">
                Cancel
              </button>
              <button
                onClick={handleChangePassword}
                disabled={pwLoading}
                className="px-5 py-2.5 bg-[#064016] text-white rounded-xl font-bold text-sm hover:bg-green-900 disabled:opacity-60"
              >
                {pwLoading ? "Updating…" : "Update Password"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ✅ NEW: Delete Account Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-red-600 flex items-center gap-2">
                <Trash2 size={20} /> Delete Account
              </h2>
              <button onClick={() => setDeleteModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full text-gray-400">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-700 text-sm leading-relaxed">
                This action is <span className="font-bold text-red-600">permanent and irreversible</span>.
                All your files, folders, and data will be deleted.
              </p>
              <p className="text-sm text-gray-600">
                Type <span className="font-mono font-bold text-red-600">DELETE</span> to confirm:
              </p>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Type DELETE"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-red-300 text-gray-800 font-mono"
              />
            </div>
            <div className="p-6 border-t border-gray-50 flex justify-end gap-3">
              <button onClick={() => setDeleteModalOpen(false)} className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 font-medium text-sm">
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirmText !== "DELETE" || deleteLoading}
                className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {deleteLoading ? "Deleting…" : "Delete My Account"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}