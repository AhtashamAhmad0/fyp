import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { User, Monitor, Smartphone, ChevronRight, LogOut, Trash2, HardDrive, Edit3 } from "lucide-react";

export default function AccountWebResponsive() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ first_name: "", last_name: "", email: "" });

  // On component mount, load user info from localStorage
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setUser({
        first_name: storedUser.first_name || "",
        last_name: storedUser.last_name || "",
        email: storedUser.email || "",
      });
    } else {
      // If no user info, redirect to signin page
      navigate("/signin");
    }
  }, [navigate]);

  const handleSignOut = () => {
    localStorage.removeItem("user");
    navigate("/signin");
  };
  const handleManageDevices = () => {
  navigate("/dashboard/devices");
};
  return (
    <div className="min-h-screen bg-[#f9fafb] font-sans text-gray-900">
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

            {/* Storage Card */}
            <section className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                <HardDrive size={16} /> Storage
              </h3>
              <div className="flex flex-col items-center">
                <div className="relative w-40 h-40 flex items-center justify-center mb-4">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="80" cy="80" r="70" stroke="#f3f4f6" strokeWidth="12" fill="transparent" />
                    <circle cx="80" cy="80" r="70" stroke="#f97316" strokeWidth="12" fill="transparent" strokeDasharray="440" strokeDashoffset="410" strokeLinecap="round" className="transition-all duration-1000" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-black text-gray-800">4.5%</span>
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">Capacity</span>
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-orange-500">89.1 MB <span className="text-gray-300 font-light mx-1">/</span> <span className="text-gray-400 font-medium text-base">2.0 GB</span></p>
                  <button className="mt-4 text-sm font-bold text-[#064016] hover:bg-green-50 px-4 py-2 rounded-full transition-colors">Upgrade Plan</button>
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
                  <h3 className="text-xl font-bold text-gray-800">2 Connected Devices</h3>
                  <p className="text-sm text-gray-500">Manage which browsers and devices can access your files.</p>
                </div>
              </div>
              <button
                onClick={handleManageDevices}
                className="w-full sm:w-auto px-8 py-3 bg-[#333] text-white rounded-2xl font-bold hover:bg-black transition-all active:scale-95 shadow-lg shadow-gray-200"
              >
                Manage
              </button>
            </div>

            {/* Account Details List */}
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-8 border-b border-gray-50">
                <h3 className="text-lg font-bold text-gray-800 tracking-tight">Personal Details</h3>
              </div>
              <div className="px-8 pb-8 divide-y divide-gray-50">
                <div className="py-5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <span className="text-gray-400 text-sm font-medium">Email Address</span>
                  <span className="text-gray-800 font-bold">{user.email}</span>
                </div>
                <div className="py-5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <span className="text-gray-400 text-sm font-medium">Account Status</span>
                  <span className="text-[#064016] font-bold bg-green-50 px-3 py-1 rounded-full text-xs self-start sm:self-auto">Premium Member</span>
                </div>
                <button className="w-full py-6 flex justify-between items-center group hover:bg-gray-50 -mx-8 px-8 transition-colors">
                  <span className="text-gray-800 font-bold">Manage offline files</span>
                  <ChevronRight size={22} className="text-gray-300 group-hover:text-[#064016] group-hover:translate-x-1 transition-all" />
                </button>
              </div>
            </div>

            {/* Actions / Danger Zone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={handleSignOut}
                className="flex items-center justify-center gap-3 py-4 border-2 border-red-50 text-red-500 rounded-2xl font-bold hover:bg-red-50 transition-all active:scale-[0.98]"
              >
                <LogOut size={20} /> Sign out of Dropbox
              </button>
              <button className="flex items-center justify-center gap-3 py-4 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition-all active:scale-[0.98]">
                <Trash2 size={20} /> Delete Account
              </button>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}
