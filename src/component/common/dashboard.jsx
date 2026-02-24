import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import { FaHome, FaFolder, FaBell, FaUser, FaSignOutAlt, FaBars } from "react-icons/fa";
import { useState } from "react";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  const links = [
    { name: "Home", path: "/dashboard", icon: <FaHome /> },
    { name: "Folder", path: "/dashboard/files", icon: <FaFolder /> },
    { name: "Notifications", path: "/dashboard/notifications", icon: <FaBell /> },
    { name: "Account", path: "/dashboard/account", icon: <FaUser /> },
  ];

  return (
    <div className="min-h-screen flex bg-gray-50 font-sans">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-white border-r border-gray-200 transition-all duration-300 flex flex-col`}
      >
        <div className="p-6 flex items-center gap-3">
          <div className="bg-emerald-600 p-2 rounded-lg text-white">
            <FaFolder size={20} />
          </div>
          {sidebarOpen && <span className="font-bold text-xl text-gray-800">DropBox</span>}
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {links.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.name}
                to={link.path}
                className={`flex items-center gap-4 px-4 py-3 rounded-xl transition-colors ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700 font-semibold"
                    : "text-gray-500 hover:bg-gray-100"
                }`}
              >
                <span className={isActive ? "text-emerald-600" : ""}>{link.icon}</span>
                {sidebarOpen && <span>{link.name}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-500 hover:text-emerald-600 transition-colors"
          >
            <FaBars size={20} />
          </button>

          <div className="flex items-center gap-4">
            <div className="text-right mr-2">
              <p className="text-sm font-medium text-gray-700">Hammad arshad</p>
              
            </div>
            <button
              onClick={() => navigate("/signin")}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg transition-all shadow-sm"
            >
              <FaSignOutAlt size={14} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Dynamic Page Content (Outlet) */}
        <main className="p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}