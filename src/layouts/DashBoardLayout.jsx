import { Outlet } from "react-router";
import AuthenticatedNavbar from "../components/AuthenticatedNavbar";
import { useAuth } from "../context/AuthContext";

export default function DashboardLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-[#F6F8F4]">
      <AuthenticatedNavbar
        user={user}
        onLogout={logout}
      />

      <main className="min-h-[calc(100vh-56px)] pt-14">
        <Outlet />
      </main>
    </div>
  );
}