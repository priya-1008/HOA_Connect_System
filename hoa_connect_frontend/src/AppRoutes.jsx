import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import PrivateRoute from "./components/PrivateRoute";

// Public / Auth Pages
import Login from "./pages/Login";
import ChangePassword from "./pages/ChangePassword";
import Register from "./pages/Resident/Register";

// Super Admin Pages
import Dashboard from "./pages/superadmin/Dashboard";
import ManageCommunities from "./pages/superadmin/ManageCommunities";
import ManageAmenities from "./pages/superadmin/ManageAmenities";
import SystemNotification from "./pages/superadmin/Notifications";

// HOA Admin Pages
import HOAAdminDashboard from "./pages/admin/AdminDashboard";
import Payments from "./pages/admin/TrackPayment";
import Residents from "./pages/admin/Residents";
import Announcements from "./pages/admin/Announcements";
import Complaints from "./pages/admin/Complaints";
import Amenities from "./pages/admin/Amenities";
import Documents from "./pages/admin/Documents";
import Meetings from "./pages/admin/Meetings";
import Polls from "./pages/admin/Polls";
import Notification from "./pages/admin/SendNotification";
import Expenses from "./pages/admin/Expenses";

// Resident Pages
import ResidentDashboard from "./pages/Resident/ResidentDashboard";
import AddPayment from "./pages/Resident/Payment";
import FinancialLedger from "./pages/Resident/FinancialLedger";
import DisplayAnnouncement from "./pages/Resident/Announcements";
import UseAmenities from "./pages/Resident/Amenities";
import AddComplaints from "./pages/Resident/Complaints";
import AddDocuments from "./pages/Resident/Documents";
import ViewPolls from "./pages/Resident/Polls";
import ViewNotifications from "./pages/Resident/ViewNotification";
import AttendMeetings from "./pages/Resident/Meetings";
import Profile from "./pages/Resident/Profile";

const AppRoutes = () => (
  <Routes>
    {/* Public Routes */}
    <Route path="/" element={<Register />} />
    <Route path="/login" element={<Login />} />
    <Route path="/forgot-password" element={<ChangePassword />} />

    {/* Super Admin Routes */}
    <Route
      path="/dashboard"
      element={
        <PrivateRoute requiredRole="superadmin">
          <Dashboard />
        </PrivateRoute>
      }
    />
    <Route
      path="/manage-communities"
      element={
        <PrivateRoute requiredRole="superadmin">
          <ManageCommunities />
        </PrivateRoute>
      }
    />
    <Route
      path="/manage-amenities"
      element={
        <PrivateRoute requiredRole="superadmin">
          <ManageAmenities />
        </PrivateRoute>
      }
    />
    <Route
      path="/notifications"
      element={
        <PrivateRoute requiredRole="superadmin">
          <SystemNotification />
        </PrivateRoute>
      }
    />

    {/* HOA Admin Routes */}
    <Route
      path="/admin-dashboard"
      element={
        <PrivateRoute requiredRole="admin">
          <HOAAdminDashboard />
        </PrivateRoute>
      }
    />
    <Route
      path="/track-payments"
      element={
        <PrivateRoute requiredRole="admin">
          <Payments />
        </PrivateRoute>
      }
    />
    <Route
      path="/expenses"
      element={
        <PrivateRoute requiredRole="admin">
          <Expenses />
        </PrivateRoute>
      }
    />
    <Route
      path="/residents"
      element={
        <PrivateRoute requiredRole="admin">
          <Residents />
        </PrivateRoute>
      }
    />
    <Route
      path="/announcements"
      element={
        <PrivateRoute requiredRole="admin">
          <Announcements />
        </PrivateRoute>
      }
    />
    <Route
      path="/complaints"
      element={
        <PrivateRoute requiredRole="admin">
          <Complaints />
        </PrivateRoute>
      }
    />
    <Route
      path="/amenities"
      element={
        <PrivateRoute requiredRole="admin">
          <Amenities />
        </PrivateRoute>
      }
    />
    <Route
      path="/documents"
      element={
        <PrivateRoute requiredRole="admin">
          <Documents />
        </PrivateRoute>
      }
    />
    <Route
      path="/meetings"
      element={
        <PrivateRoute requiredRole="admin">
          <Meetings />
        </PrivateRoute>
      }
    />
    <Route
      path="/polls"
      element={
        <PrivateRoute requiredRole="admin">
          <Polls />
        </PrivateRoute>
      }
    />
    <Route
      path="/notification"
      element={
        <PrivateRoute requiredRole="admin">
          <Notification />
        </PrivateRoute>
      }
    />

    {/* HOA Resident Routes */}
    <Route
      path="/resident-dashboard"
      element={
        <PrivateRoute requiredRole="resident">
          <ResidentDashboard />
        </PrivateRoute>
      }
    />
    <Route
      path="/add-payments"
      element={
        <PrivateRoute requiredRole="resident">
          <AddPayment />
        </PrivateRoute>
      }
    />
    <Route
      path="/financial-ledger"
      element={
        <PrivateRoute requiredRole="resident">
          <FinancialLedger />
        </PrivateRoute>
      }
    />
    <Route
      path="/view-announcements"
      element={
        <PrivateRoute requiredRole="resident">
          <DisplayAnnouncement />
        </PrivateRoute>
      }
    />
    <Route
      path="/add-complaints"
      element={
        <PrivateRoute requiredRole="resident">
          <AddComplaints />
        </PrivateRoute>
      }
    />
    <Route
      path="/use-amenities"
      element={
        <PrivateRoute requiredRole="resident">
          <UseAmenities />
        </PrivateRoute>
      }
    />
    <Route
      path="/add-documents"
      element={
        <PrivateRoute requiredRole="resident">
          <AddDocuments />
        </PrivateRoute>
      }
    />
    <Route
      path="/attend-meetings"
      element={
        <PrivateRoute requiredRole="resident">
          <AttendMeetings />
        </PrivateRoute>
      }
    />
    <Route
      path="/view-polls"
      element={
        <PrivateRoute requiredRole="resident">
          <ViewPolls />
        </PrivateRoute>
      }
    />
    <Route
      path="/view-notification"
      element={
        <PrivateRoute requiredRole="resident">
          <ViewNotifications />
        </PrivateRoute>
      }
    />
    <Route
      path="/profile"
      element={
        <PrivateRoute requiredRole="resident">
          <Profile />
        </PrivateRoute>
      }
    />

    {/* Redirect any unknown route */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default AppRoutes;
