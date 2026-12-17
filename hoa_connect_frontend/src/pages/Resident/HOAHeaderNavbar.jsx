import React from "react";
import {
  HomeIcon,
  BuildingOffice2Icon,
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
  { label: "Dashboard", icon: HomeIcon, path: "/resident-dashboard" },
  { label: "Announcements", icon: MegaphoneIcon, path: "/view-announcements" },
  { label: "Complaints", icon: ClipboardDocumentListIcon, path: "/add-complaints" },
  { label: "Amenities", icon: BuildingOffice2Icon, path: "/use-amenities" },
  { label: "Documents", icon: FolderIcon, path: "/add-documents" },
  { label: "Meetings", icon: ChatBubbleBottomCenterTextIcon, path: "/attend-meetings" },
  { label: "Payments", icon: CurrencyDollarIcon, path: "/add-payments" },
  { label: "Financials", icon: BanknotesIcon, path: "/financial-ledger" },
  { label: "Notifications", icon: BellIcon, path: "/view-notification" },
  { label: "Polls", icon: ChartBarIcon, path: "/view-polls" },
];

const HOAHeaderNavbar = ({ children }) => (
  <AppShell
    navLinks={NAV_LINKS}
    roleTitle="Resident Portal"
    welcomeLabel="Welcome! RESIDENT"
    showProfileButton
    unreadEndpoint="/resident/notifications/unread-count"
    notificationsPath="/view-notification"
  >
    {children}
  </AppShell>
);

export default HOAHeaderNavbar;
