import React from "react";
import {
  HomeIcon,
  BuildingOffice2Icon,
  UsersIcon,
  BellIcon,
  CurrencyDollarIcon,
  MegaphoneIcon,
  ClipboardDocumentListIcon,
  FolderIcon,
  ChatBubbleBottomCenterTextIcon,
  ChartBarIcon,
  BanknotesIcon,
} from "@heroicons/react/24/outline";
import AppShell from "../../components/AppShell";

const NAV_LINKS = [
  { label: "Dashboard", icon: HomeIcon, path: "/admin-dashboard" },
  { label: "Residents", icon: UsersIcon, path: "/residents" },
  { label: "Announcements", icon: MegaphoneIcon, path: "/announcements" },
  { label: "Complaints", icon: ClipboardDocumentListIcon, path: "/complaints" },
  { label: "Amenities", icon: BuildingOffice2Icon, path: "/amenities" },
  { label: "Documents", icon: FolderIcon, path: "/documents" },
  { label: "Meetings", icon: ChatBubbleBottomCenterTextIcon, path: "/meetings" },
  { label: "Payments", icon: CurrencyDollarIcon, path: "/track-payments" },
  { label: "Expenses", icon: BanknotesIcon, path: "/expenses" },
  { label: "Notifications", icon: BellIcon, path: "/notification" },
  { label: "Polls", icon: ChartBarIcon, path: "/polls" },
];

const HOAHeaderNavbar = ({ children }) => (
  <AppShell
    navLinks={NAV_LINKS}
    roleTitle="HOA Admin Portal"
    welcomeLabel="Welcome! ADMIN"
  >
    {children}
  </AppShell>
);

export default HOAHeaderNavbar;
