import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  User, Monitor, Smartphone, ChevronRight, 
  LogOut, Trash2, HardDrive, Edit3, X 
} from "lucide-react";
import axios from "../service/axios";

export default function AccountWebResponsive() {
  const navigate = useNavigate();
  
  // State for user info, device count, and storage
  const [user, setUser] = useState({ id: null, first_name: "", last_name: "", email: "" });
  const [deviceCount, setDeviceCount] = useState(0);
  const [storage, setStorage] = useState({ used_bytes: 0, total_bytes: 2147483648, percentage: 0 });
  
  // Modal and Device List states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [devices, setDevices] = useState([]);

  // Load user and initial data
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    
    if (storedUser && storedUser.user_id) { 
      setUser({
        id: storedUser.user_id,
        first_name: storedUser.first_name || "",
        last_name: storedUser.last_name || "",
        email: storedUser.email || "",
      });
      fetchDeviceData(storedUser.user_id); 
      fetchStorageData(storedUser.user_id); // New storage fetch
    } else {
      navigate("/signin");
    }
  }, [navigate]);

  // Fetch Storage Information
  const fetchStorageData = async (userId) => {
    try {
      const res = await axios.get(`/files/storage/${userId}`);
      if (res.data.success) {
        const used = res.data.used_bytes;
        const total = res.data.total_bytes;
        // Calculate percentage for the SVG circle
        const calcPercent = (used / total) * 100;
        
        setStorage({
          used_bytes: used,
          total_bytes: total,
          percentage: calcPercent.toFixed(1)
        });
      }
    } catch (error) {
      console.error("Error fetching storage info", error);
    }
  };

  // Helper to format bytes to MB or GB
  const formatSize = (bytes) => {
    if (bytes === 0) return "0 MB";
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
    } catch (error) {
      console.error("Error fetching devices", error);
    }
  };

  const removeDevice = async (deviceId) => {
    try {
      const res = await axios.delete(`/devices/remove/${deviceId}`);
      if (res.data.success) {
        fetchDeviceData(user.id);
      }
    } catch (error) {
      console.error("Failed to remove device", error);
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("user");
    navigate("/signin");
  };

  // SVG Math: 440 is the full circumference (strokeDasharray)
  const strokeDashoffset = 440 - (440 * storage.percentage) / 100;

  return (
    <div className="min-h-screen bg-[#f9fafb] font-sans text-gray-900 relative">
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* LEFT SIDEBAR */}
          <div className="lg:col-span-4 space-y-6">
            {/* Profile Card */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex flex-col items-center text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-2 bg-[#064016]"></div>
              <div className="relative group mb-4">
                <div className="w-28 h-28 bg-gray-50 border-2 border-[#064016] rounded-full flex items-center justify-center overflow-hidden">
                  <User size={70} className="text-[#064016] translate-y-2" />
                </div>
                <button className="absolute bottom-1 right-1 bg-white p-2 rounded-full shadow-md border border-gray-200 text-gray-600 hover:text-[#064016] transition-colors">
                  <Edit3 size={16} />
                </button>
              </div>
              <h2 className="text-2xl font-bold">{user.first_name} {user.last_name}</h2>
              <p className="text-gray-500 mb-6">{user.email}</p>
            </section>

            {/* Storage Card - NOW EXECUTING REAL DATA */}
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
                  <button className="mt-4 text-xs font-bold text-[#064016] bg-green-50/50 hover:bg-green-50 px-4 py-2 rounded-full transition-colors">
                    Clear Cache
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT CONTENT */}
          <div className="lg:col-span-8 space-y-6">
            {/* Devices Card */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl shadow-sm border border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-6">
              <div className="flex gap-6 items-center">
                <div className="flex -space-x-4">
                  <div className="bg-gray-50 p-4 rounded-2xl border-4 border-white shadow-sm"><Smartphone size={32} className="text-gray-700" /></div>
                  <div className="bg-gray-50 p-4 rounded-2xl border-4 border-white shadow-sm"><Monitor size={32} className="text-gray-700" /></div>
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-800">{deviceCount} Connected Devices</h3>
                  <p className="text-sm text-gray-500">Manage which browsers and devices can access your files.</p>
                </div>
              </div>
              <button 
                onClick={() => setIsModalOpen(true)} 
                className="w-full sm:w-auto px-8 py-3 bg-[#333] text-white rounded-2xl font-bold hover:bg-black transition-all active:scale-95 shadow-lg shadow-gray-200"
              >
                Manage
              </button>
            </div>

            {/* Account Details */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-gray-50">
                <h3 className="text-lg font-bold text-gray-800 tracking-tight">Personal Details</h3>
              </div>
              <div className="px-8 pb-8 divide-y divide-gray-50">
                <div className="py-5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <span className="text-gray-400 text-sm font-medium">Email Address</span>
                  <span className="text-gray-800 font-bold">{user.email}</span>
                </div>
                {/* <div className="py-5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <span className="text-gray-400 text-sm font-medium">Account Status</span>
                  <span className="text-[#064016] font-bold bg-green-50 px-3 py-1 rounded-full text-xs self-start sm:self-auto">Premium Member</span>
                </div> */}
              </div>
            </div>

            {/* Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button onClick={handleSignOut} className="flex items-center justify-center gap-3 py-4 border-2 border-red-50 text-red-500 rounded-2xl font-bold hover:bg-red-50 transition-all active:scale-[0.98]">
                <LogOut size={20} /> Sign out
              </button>
              <button className="flex items-center justify-center gap-3 py-4 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition-all active:scale-[0.98]">
                <Trash2 size={20} /> Delete Account
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* --- MODAL (Same as before) --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-bold text-gray-800">Connected Devices</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-3">
              {devices.map((device) => (
                <div key={device.Id} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-white rounded-xl shadow-sm">
                      {device.DeviceType === "Mobile" ? <Smartphone size={20} className="text-gray-600" /> : <Monitor size={20} className="text-gray-600" />}
                    </div>
                    <div>
                      <p className="font-bold text-gray-800 text-sm">{device.DeviceName}</p>
                      <p className="text-[10px] text-gray-400 font-medium tracking-wider">{device.IPAddress}</p>
                    </div>
                  </div>
                  <button onClick={() => removeDevice(device.Id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all">
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
            <div className="p-6 border-t border-gray-50 flex justify-end">
              <button onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold text-sm">Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}