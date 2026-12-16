import React from "react";
import {
  HomeIcon,
  BuildingOffice2Icon,
  UsersIcon,
  BellIcon,
} from "@heroicons/react/24/outline";
import AppShell from "../../components/AppShell";

const NAV_LINKS = [
  { label: "Dashboard", icon: HomeIcon, path: "/dashboard" },
  { label: "Communities", icon: BuildingOffice2Icon, path: "/manage-communities" },
  { label: "Amenities", icon: UsersIcon, path: "/manage-amenities" },
  { label: "Notifications", icon: BellIcon, path: "/notifications" },
];

const HeaderNavbar = ({ children, darkMode, setDarkMode }) => (
  <AppShell
    navLinks={NAV_LINKS}
    roleTitle="Super Admin Portal"
    welcomeLabel="Super Admin"
    darkMode={darkMode}
    setDarkMode={setDarkMode}
  >
    <div className="p-4 sm:p-6 lg:p-8">{children}</div>
  </AppShell>
);

export default HeaderNavbar;
