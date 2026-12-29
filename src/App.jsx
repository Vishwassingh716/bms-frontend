import { BrowserRouter, Routes, Route } from "react-router";

import "./App.css";

import Home from "./pages/Home";
import RegisterPage from "./pages/RegisterPage";
import LoginPage from "./pages/LoginPage";
import { AuthProvider } from "./context/AuthContext";
import DashboardPage from "./pages/DashboardPage";
import DashboardLayout from "./layouts/DashBoardLayout";
import UserPage from "./pages/UserPage";
import AcceptInvitationPage from "./pages/AcceptInvitationPage";
import RoleProtectedRoute from "./routes/RoleProtectedRoutes";
import { useAuth } from "./context/AuthContext";
import NotFoundPage from "./pages/NotFoundPage";
import ContactsPage from "./pages/ContactsPage";
import LeadPage from "./pages/LeadPage";
import LeadDetailPage from "./pages/LeadDetailPage";
import OrganizationPage from "./pages/OrganizationPage";
import DealsPage from "./pages/DealsPage";
import AccessControlPage from "./pages/AccessControlPage";
import DealDetailPage from "./pages/DealDetailPage";
function AppRoutes() {
  const { user, loading } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/accept-invitation" element={<AcceptInvitationPage />} />

      <Route element={<DashboardLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route
          element={
            <RoleProtectedRoute
              user={user}
              loading={loading}
              allowedRoles={["ROLE_COMPANY_ADMIN", "ROLE_SALES_EXECUTIVE"]}
            />
          }
        >
        <Route path="/leads" element={<LeadPage />} />
        <Route path="/leads/:id" element={<LeadDetailPage />} />
        <Route path="/organization" element={<OrganizationPage />} />
        <Route path="/deals" element={<DealsPage />} />
        {/* Deal detail */}
        <Route path="/deals/:dealId" element={<DealDetailPage />} />
        </Route>

        <Route
          element={
            <RoleProtectedRoute
              user={user}
              loading={loading}
              allowedRoles={["ROLE_COMPANY_ADMIN"]}
            />
          }
        >
          <Route path="/users" element={<UserPage />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/accesscontrol" element={<AccessControlPage />} />
        </Route>

        {/* Always keep this last */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
