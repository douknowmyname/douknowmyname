import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard, PieChart, Target, Receipt, LineChart,
  BarChart3, User2, LogOut, Sparkles,
} from "lucide-react";

const items = [
  { to: "/dashboard",   label: "Dashboard",     icon: LayoutDashboard, testid: "nav-dashboard" },
  { to: "/portfolio",   label: "Portfolio",     icon: PieChart,        testid: "nav-portfolio" },
  { to: "/transactions",label: "Transactions",  icon: Receipt,         testid: "nav-transactions" },
  { to: "/goals",       label: "Goals",         icon: Target,          testid: "nav-goals" },
  { to: "/markets",     label: "Markets",       icon: LineChart,       testid: "nav-markets" },
  { to: "/analytics",   label: "Analytics",     icon: BarChart3,       testid: "nav-analytics" },
  { to: "/profile",     label: "Profile",       icon: User2,           testid: "nav-profile" },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <aside className="w-64 shrink-0 h-screen sticky top-0 border-r border-zinc-900 bg-[#0a0a0a] flex flex-col" data-testid="sidebar">
      <div className="px-6 pt-7 pb-5">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-md bg-[#CCFF00] flex items-center justify-center">
            <Sparkles size={16} className="text-black" />
          </div>
          <div className="text-lg font-semibold tracking-tight">WealthOS</div>
        </div>
        <div className="text-[11px] text-zinc-500 mt-1 uppercase tracking-widest">
          Private Beta
        </div>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {items.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            data-testid={it.testid}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 h-10 rounded-md text-sm transition-colors ${
                isActive
                  ? "bg-white/10 text-white"
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
              }`
            }
          >
            <it.icon size={16} />
            <span>{it.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-zinc-900 p-4 flex items-center justify-between">
        <div className="min-w-0">
          <div className="text-sm font-medium truncate" data-testid="sidebar-user-name">
            {user?.name || "Guest"}
          </div>
          <div className="text-xs text-zinc-500 truncate">{user?.email}</div>
        </div>
        <button
          onClick={handleLogout}
          className="h-9 w-9 rounded-md border border-zinc-800 hover:border-zinc-600 flex items-center justify-center text-zinc-400 hover:text-white"
          title="Log out"
          data-testid="logout-btn"
        >
          <LogOut size={15} />
        </button>
      </div>
    </aside>
  );
}
