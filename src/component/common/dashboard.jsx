import { Link, useLocation, useNavigate, Outlet } from "react-router-dom";
import { FaHome, FaFolder, FaBell, FaUser, FaSignOutAlt, FaBars } from "react-icons/fa";
import { useState ,useEffect} from "react";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
const [isMobile, setIsMobile] = useState(window.innerWidth < 768);  
    const [user, setUser] = useState({ first_name: "", last_name: "", email: "" });
  const location = useLocation();
  const navigate = useNavigate();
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

  const links = [
    { name: "Home", path: "/dashboard", icon: <FaHome /> },
    { name: "Folder", path: "/dashboard/files", icon: <FaFolder /> },
    { name: "Notifications", path: "/dashboard/notifications", icon: <FaBell /> },
    { name: "Account", path: "/dashboard/account", icon: <FaUser /> },
    // { name: "Devices", path: "/dashboard/devices", icon: <FaBars /> }
  ];

  return (
    <div className="min-h-screen flex bg-gray-50 font-sans text-gray-900">
      {/* Sidebar - Deep Green 900 */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-green-900 transition-all duration-300 flex flex-col shadow-2xl z-20 `}
      >
        <div className="p-6 flex items-center gap-3 border-b border-green-800/50">
          <div className="bg-white p-2 rounded-lg text-green-900 shadow-sm">
            <FaFolder size={20}  />
          </div>
          {sidebarOpen && <span className="font-bold text-xl text-white tracking-tight">DropBox</span>}
        </div>

        <nav className="flex-1 px-3 space-y-1 mt-6 ">
          {links.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.name}
                to={link.path}
                className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive
                    ? "bg-green-800 text-white shadow-lg"
                    : "text-green-100 hover:bg-green-800/40 hover:text-white"
                }`}
              >
                <span className={isActive ? "text-white" : "text-green-300"}>{link.icon}</span>
                {sidebarOpen && <span className="text-sm font-medium">{link.name}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Navbar - Green 900 */}
        <header className="h-16 bg-green-900 flex items-center justify-between px-8 shadow-md border-l border-green-800">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-green-100 hover:text-white p-2 rounded-full hover:bg-green-800 transition-colors"
          >
            <FaBars size={18}  />
          </button>

          <div className="flex items-center gap-6">
            <div className="text-right border-r border-green-800 pr-4">
              <p className="text-lg font-semibold text-white">{user.first_name} {user.last_name}</p>
            </div>
            
            <button
              onClick={() => navigate("/signin")}
              className="flex items-center gap-2 bg-green-50 text-green-900 hover:bg-white px-4 py-2 rounded-lg font-bold text-xs transition-all transform hover:scale-105 active:scale-95 shadow-sm"
            >
              <FaSignOutAlt />
              <span>LOGOUT</span>
            </button>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="p-8 overflow-y-auto bg-gray-50 flex-1">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}