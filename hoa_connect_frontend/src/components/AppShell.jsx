import React, { useState, useEffect, useContext } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  ArrowRightOnRectangleIcon,
  SunIcon,
  MoonIcon,
  Bars3Icon,
  XMarkIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  UserCircleIcon,
  BellIcon,
} from "@heroicons/react/24/outline";
import api from "../api/axios";
import { AuthContext } from "../context/AuthContext";

const AppShell = ({
  children,
  navLinks = [],
  roleTitle = "Portal",
  welcomeLabel = "",
  showProfileButton = false,
  unreadEndpoint = "",
  notificationsPath = "",
  darkMode: controlledDarkMode,
  setDarkMode: setControlledDarkMode,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useContext(AuthContext);

  const [internalDarkMode, setInternalDarkMode] = useState(
    () => localStorage.getItem("darkMode") === "true"
  );
  const darkMode =
    typeof controlledDarkMode === "boolean" ? controlledDarkMode : internalDarkMode;

  const [desktopCollapsed, setDesktopCollapsed] = useState(
    () => localStorage.getItem("sidebarCollapsed") === "true"
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!unreadEndpoint) return;
    let active = true;
    const fetchUnread = async () => {
      try {
        const res = await api.get(unreadEndpoint);
        if (active && typeof res.data?.unreadCount === "number") {
          setUnreadCount(res.data.unreadCount);
        }
      } catch {
        // Ignore transient polling failures
      }
    };
    fetchUnread();
    const timer = setInterval(fetchUnread, 30000);
    const onUpdated = () => fetchUnread();
    window.addEventListener("notificationsUpdated", onUpdated);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("notificationsUpdated", onUpdated);
    };
  }, [unreadEndpoint]);

  useEffect(() => {
    localStorage.setItem("sidebarCollapsed", String(desktopCollapsed));
  }, [desktopCollapsed]);

  useEffect(() => {
    localStorage.setItem("darkMode", String(darkMode));
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const toggleDarkMode = () => {
    if (typeof setControlledDarkMode === "function") {
      setControlledDarkMode((prev) => !prev);
    } else {
      setInternalDarkMode((prev) => !prev);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const renderNavItems = (isCollapsed = false) =>
    navLinks.map((link) => {
      const { label, path } = link;
      const NavIcon = link.icon;
      const isActive = location.pathname === path;
      const showBadge =
        unreadCount > 0 && notificationsPath && path === notificationsPath;
      return (
        <button
          key={path}
          type="button"
          onClick={() => navigate(path)}
          title={isCollapsed ? label : undefined}
          className={`relative w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
            isCollapsed ? "justify-center px-0" : ""
          } ${
            isActive
              ? "bg-[#0d9488] text-white shadow-sm"
              : "text-teal-100/90 hover:bg-white/10 hover:text-white"
          }`}
        >
          <NavIcon className="w-5 h-5 shrink-0" />
          {!isCollapsed && (
            <span className="flex-1 text-left truncate">{label}</span>
          )}
          {showBadge && !isCollapsed && (
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-400 text-slate-900">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
          {showBadge && isCollapsed && (
            <span className="absolute top-1.5 right-3 w-2 h-2 rounded-full bg-amber-400" />
          )}
        </button>
      );
    });

  return (
    <div className="min-h-screen w-full flex bg-[#f4f7f9] dark:bg-[#0b1220] text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col justify-between shrink-0 bg-[#134e4a] dark:bg-[#0d1526] text-white border-r border-teal-900/40 dark:border-slate-800 transition-all duration-300 sticky top-0 h-screen ${
          desktopCollapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="flex flex-col min-h-0 flex-1">
          {/* Brand Header */}
          <div className="h-16 px-4 flex items-center justify-between border-b border-white/10 shrink-0">
            <div className={`flex items-center gap-2.5 min-w-0 ${desktopCollapsed ? "justify-center w-full" : ""}`}>
              <div className="w-9 h-9 rounded-xl bg-[#0d9488] flex items-center justify-center font-extrabold text-sm text-white shadow-sm shrink-0">
                HC
              </div>
              {!desktopCollapsed && (
                <div className="min-w-0">
                  <div className="text-sm font-bold tracking-tight truncate">
                    HOA Connect
                  </div>
                  <div className="text-xs text-teal-200/80 truncate">
                    {roleTitle}
                  </div>
                </div>
              )}
            </div>
            {!desktopCollapsed && (
              <button
                type="button"
                onClick={() => setDesktopCollapsed(true)}
                className="p-1.5 rounded-lg text-teal-200 hover:bg-white/10 hover:text-white transition"
                aria-label="Collapse sidebar"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>
            )}
          </div>

          {desktopCollapsed && (
            <div className="flex justify-center pt-2 pb-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setDesktopCollapsed(false)}
                className="p-1.5 rounded-lg text-teal-200 hover:bg-white/10 hover:text-white transition"
                aria-label="Expand sidebar"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Scrollable Nav */}
          <nav className="flex-1 overflow-y-auto sidebar-scroll px-2.5 py-2 space-y-0.5">
            {renderNavItems(desktopCollapsed)}
          </nav>
        </div>

        {/* Logout */}
        <div className="p-3 border-t border-white/10 shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            title={desktopCollapsed ? "Logout" : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-teal-100 hover:bg-red-500/20 hover:text-white transition ${
              desktopCollapsed ? "justify-center" : ""
            }`}
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5 shrink-0" />
            {!desktopCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-[#134e4a] dark:bg-[#0d1526] text-white flex flex-col justify-between shadow-2xl">
            <div className="flex flex-col min-h-0 flex-1">
              <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#0d9488] flex items-center justify-center font-extrabold text-sm text-white">
                    HC
                  </div>
                  <div>
                    <div className="text-sm font-bold">HOA Connect</div>
                    <div className="text-xs text-teal-200/80">{roleTitle}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 rounded-lg text-teal-100 hover:bg-white/10"
                  aria-label="Close menu"
                >
                  <XMarkIcon className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {renderNavItems(false)}
              </nav>
            </div>
            <div className="p-3 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-teal-100 hover:bg-red-500/20 hover:text-white transition"
              >
                <ArrowRightOnRectangleIcon className="w-5 h-5 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Clean Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#111a2e]/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 -ml-1 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Bars3Icon className="w-6 h-6" />
            </button>
            <div className="flex items-center gap-2 min-w-0 md:hidden">
              <div className="w-8 h-8 rounded-lg bg-[#0f766e] flex items-center justify-center text-white text-xs font-extrabold shrink-0">
                HC
              </div>
              <span className="font-bold text-base text-slate-900 dark:text-white truncate">
                HOA Connect
              </span>
            </div>
            <span className="hidden md:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-[#0f766e] dark:bg-teal-950/60 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800">
              🏘️ HOA Connect System
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {welcomeLabel && (
              <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                {welcomeLabel}
              </span>
            )}

            {notificationsPath && (
              <button
                type="button"
                onClick={() => navigate(notificationsPath)}
                className="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
                aria-label="Notifications"
                title="Notifications"
              >
                <BellIcon className="w-5 h-5 text-[#0f766e] dark:text-teal-300" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleDarkMode}
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
              aria-label="Toggle Theme"
              title="Toggle light/dark theme"
            >
              {darkMode ? (
                <SunIcon className="w-5 h-5 text-amber-400" />
              ) : (
                <MoonIcon className="w-5 h-5 text-[#0f766e]" />
              )}
            </button>

            {showProfileButton && (
              <button
                type="button"
                onClick={() => navigate("/profile")}
                className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#0f766e] dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-slate-700 transition"
                title="Profile"
                aria-label="Profile"
              >
                <UserCircleIcon className="w-6 h-6" />
              </button>
            )}
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 w-full min-w-0">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AppShell;
