import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import {
  Home,
  Search,
  UserCircle,
  X,
  Users,
  BriefcaseBusiness,
  CalendarDays,
  LayoutDashboard,
  Building2,
  LogOut,
  Settings,
  Menu,
  Contact,
} from "lucide-react";

const mainPages = [
  {
    name: "Dashboard",
    path: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Leads",
    path: "/leads",
    icon: Users,
  },
  {
    name: "Deals",
    path: "/deals",
    icon: BriefcaseBusiness,
  },
  {
    name: "Activities",
    path: "/activities",
    icon: CalendarDays,
  },
  {
    name: "Contacts",
    path: "/contacts",
    icon: Contact,
  },
  {
    name: "Users",
    path: "/users",
    icon: UserCircle,
  },
];

const secondaryPages = [
  {
    name: "Team Members",
    path: "/team",
    icon: Users,
  },
  {
    name: "Organization",
    path: "/organization",
    icon: Building2,
  },
  {
    name: "Access Control",
    path: "/accesscontrol",
    icon: Settings,
  },
  {
    name: "Settings",
    path: "/settings",
    icon: Settings,
  },
];

const AuthenticatedNavbar = ({ user, onSearch, onLogout }) => {
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  const normalizePath = (path) => {
    if (path.length > 1 && path.endsWith("/")) {
      return path.slice(0, -1);
    }
    return path;
  };

  const currentPath = normalizePath(location.pathname);

  const allPages = [...mainPages, ...secondaryPages];

  const currentPage = allPages
    .filter((item) => {
      const path = normalizePath(item.path);
      return currentPath === path || currentPath.startsWith(`${path}/`);
    })
    .sort(
      (a, b) => normalizePath(b.path).length - normalizePath(a.path).length,
    )[0];

  const CurrentIcon = currentPage?.icon || LayoutDashboard;

  const closeMenus = () => {
    setSidebarOpen(false);
    setProfileOpen(false);
    setMobileSearchOpen(false);
  };

  const handleSearch = (value) => {
    setSearch(value);
    onSearch?.(value);
  };

  const handleLogout = () => {
    setProfileOpen(false);
    onLogout?.();
  };

  const renderNavLink = (item) => {
    const Icon = item.icon;

    return (
      <NavLink
        key={item.path}
        to={item.path}
        onClick={closeMenus}
        className={({ isActive }) =>
          `group flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200 ${
            isActive
              ? "bg-[#00A875]/15 text-[#43D9A3] shadow-[inset_3px_0_0_#00A875]"
              : "text-[#B6C5BB] hover:bg-white/[0.07] hover:text-white"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <Icon
              size={19}
              className={
                isActive
                  ? "text-[#43D9A3]"
                  : "text-[#8FA398] group-hover:text-white"
              }
            />
            <span className="font-medium">{item.name}</span>
          </>
        )}
      </NavLink>
    );
  };

  const isAdmin = user?.roles?.includes("ROLE_COMPANY_ADMIN");
  return (
    <>
      {/* Sidebar backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px]"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed bottom-0 left-0 top-0 z-50 flex w-64 flex-col border-r border-white/[0.07] bg-[#17251F] shadow-2xl transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar header */}
        <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5">
          <Link
            to="/dashboard"
            onClick={closeMenus}
            className="text-xl font-semibold tracking-tight"
          >
            <span className="text-white">One</span>
            <span className="text-[#35D69B]">Space</span>
          </Link>

          <button
            onClick={() => setSidebarOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#A9B9AE] transition hover:bg-white/10 hover:text-white"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Sidebar navigation */}
        <div className="sidebar-scroll min-h-0 flex-1 px-3 py-6">
          <p className="mb-3 px-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71877A]">
            Workspace
          </p>

          <nav className="space-y-1">
            {mainPages
              .filter(
                (item) =>
                  (item.path !== "/users" && item.path !== "/contacts") ||
                  isAdmin,
              )
              .map(renderNavLink)}
          </nav>

          <div className="my-6 border-t border-white/0.08" />

          <p className="mb-3 px-4 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#71877A]">
            Organization
          </p>

          <nav className="space-y-1">{secondaryPages.map(renderNavLink)}</nav>
        </div>

        {/* Sidebar footer */}
        <div className="border-t border-white/0.08 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/0.05 p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00A875]/20 text-sm font-semibold text-[#43D9A3]">
              {user?.username?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-white">
                {user?.username || "Workspace user"}
              </p>
              <p className="text-xs text-[#91A59A]">
                {user?.tenant || "Workspace"}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Navbar */}
      <header
        className={`fixed right-0 top-0 z-30 h-14 border-b border-white/0.08 bg-[#17251F] text-white shadow-[0_3px_12px_rgba(0,0,0,0.12)] transition-all duration-300 ${
          sidebarOpen ? "left-64" : "left-0"
        }`}
      >
        <div className="flex h-full items-center justify-between gap-4 px-4 sm:px-6">
          {/* Left section */}
          <div className="flex min-w-0 items-center gap-3">
            {!sidebarOpen ? (
              <button
                onClick={() => {
                  setSidebarOpen(true);
                  setProfileOpen(false);
                  setMobileSearchOpen(false);
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/0.06 text-[#DCE8DF] transition hover:border-[#00A875]/40 hover:bg-[#00A875]/15 hover:text-[#43D9A3]"
                aria-label="Open workspace menu"
              >
                <Home size={21} />
              </button>
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#00A875]/30 bg-[#00A875]/10 text-[#43D9A3]">
                <Menu size={20} />
              </div>
            )}

            <div className="h-6 w-px shrink-0 bg-white/15" />

            <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-[#E3ECE5]">
              <CurrentIcon size={18} className="shrink-0 text-[#43D9A3]" />
              <span className="truncate">
                {currentPage?.name || "Workspace"}
              </span>
            </div>
          </div>


          {/* Desktop search */}
          <div className="hidden w-100px max-w-560px items-center rounded-xl border border-white/10 bg-white/[0.07] px-4 transition focus-within:border-[#00A875]/60 focus-within:bg-white/0.10 md:flex">
            <Search size={19} className="shrink-0 text-[#91A59A]" />

            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search..."
              className="h-8 w-full bg-transparent px-3 text-sm text-white outline-none placeholder:text-[#9EAEA3]"
            />
          </div>

          {/* Right section */}
          <div className="relative flex shrink-0 items-center gap-2">
            {/* Mobile search */}
            <button
              onClick={() => {
                setMobileSearchOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full text-[#D1DED5] transition hover:bg-white/10 hover:text-[#43D9A3] md:hidden"
              aria-label="Toggle search"
            >
              <Search size={20} />
            </button>

            {/* Profile */}
            <button
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setMobileSearchOpen(false);
              }}
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition ${
                profileOpen
                  ? "border-[#00A875]/50 bg-[#00A875]/15 text-[#43D9A3]"
                  : "border-white/10 bg-white/0.06 text-[#DCE8DF] hover:border-[#00A875]/40 hover:bg-[#00A875]/10 hover:text-[#43D9A3]"
              }`}
              aria-label="Open profile menu"
            >
              <UserCircle size={22} />
            </button>

            {/* Profile dropdown */}
            {profileOpen && (
              <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl border border-[#DCE5DA]/20 bg-[#20332A] py-2 shadow-2xl">
                <div className="border-b border-white/0.08 px-4 py-3">
                  <p className="truncate text-sm font-medium text-white">
                    {user?.username || "Workspace user"}
                  </p>
                  <p className="mt-1 text-xs text-[#9CAF9F]">
                    {user?.roles?.[0]
                      ?.replace(/^ROLE_/, "")
                      .replaceAll("_", " ") || "Workspace user"}
                  </p>
                </div>

                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-sm text-[#D0DED3] transition hover:bg-white/[0.07] hover:text-[#43D9A3]"
                >
                  <Settings size={17} />
                  Settings
                </Link>

                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm text-[#D0DED3] transition hover:bg-red-500/10 hover:text-red-300"
                >
                  <LogOut size={17} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile search panel */}
        {mobileSearchOpen && (
          <div className="absolute left-0 right-0 top-14 border-b border-white/10 bg-[#17251F] p-3 shadow-lg md:hidden">
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.07] px-4">
              <Search size={18} className="text-[#91A59A]" />

              <input
                type="text"
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search..."
                autoFocus
                className="h-11 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#9EAEA3]"
              />
            </div>
          </div>
        )}
      </header>
    </>
  );
};

export default AuthenticatedNavbar;
