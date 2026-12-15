import React, { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const ROLE_HOME = {
  superadmin: "/dashboard",
  admin: "/admin-dashboard",
  resident: "/resident-dashboard",
};

const PrivateRoute = ({ children, requiredRole }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) return <div>Loading...</div>;

  if (!user || !user.token) return <Navigate to="/login" replace />;

  if (requiredRole) {
    const allowedRoles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    if (!user.role || !allowedRoles.includes(user.role)) {
      const fallback = ROLE_HOME[user.role] || "/login";
      return <Navigate to={fallback} replace />;
    }
  }

  return children;
};

export default PrivateRoute;
