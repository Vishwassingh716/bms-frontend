
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import axiosInstance from "../api/axiosInstance";
import { useNavigate } from "react-router";

import { useLocation } from "react-router";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  const checkAuth = useCallback(async () => {
    try {
      const response = await axiosInstance.get("/auth/me");
      setUser(response.data);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);


  const location = useLocation();


  useEffect(() => {
    const protectedPaths = [
        "/dashboard",
        "/users",
        "/contacts",
        "/leads",
        "/organization",
        "/deals",
        "/accesscontrol",
    ];

    const isProtectedRoute = protectedPaths.some(
        (path) =>
            location.pathname === path ||
            location.pathname.startsWith(path + "/")
    );

    if (!isProtectedRoute) {
        setLoading(false);
        return;
    }

    setLoading(true);
    checkAuth();
}, [location.pathname, checkAuth]);
  const login = async (credentials) => {
    const response = await axiosInstance.post("/auth/login", credentials);

    // The server should set the HTTP-only cookie.
    // Do not store or read the JWT in JavaScript.
    if (response.data.user) {
      setUser(response.data.user);
    } else {
      await checkAuth();
    }
    console.log("Login response:", response.data);
    return response.data;
  };

  const registerTenant = async (tenantData) => {
    const response = await axiosInstance.post(
      "/auth/registertenant",
      tenantData
    );

    return response.data;
  };

  const logout = async () => {
    try {
      await axiosInstance.post("/auth/logout");
    } finally {
      setUser(null);
      navigate("/login");
    }
  };

  const value = {
    user,
    isAuthenticated: Boolean(user),
    loading,
    login,
    registerTenant,
    logout,
    checkAuth,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used within AuthProvider"
    );
  }

  return context;
};
