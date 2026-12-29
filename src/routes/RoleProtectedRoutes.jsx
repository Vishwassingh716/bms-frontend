import { Navigate, Outlet } from "react-router";

const RoleProtectedRoute = ({ user, loading, allowedRoles }) => {
  // Wait for /auth/me to finish first
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading...
      </div>
    );
  }

  // Not logged in
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check role
  const hasAccess = allowedRoles.some((role) =>
    user.roles?.includes(role)
  );

  if (!hasAccess) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};

export default RoleProtectedRoute;