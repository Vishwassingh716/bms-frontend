import React from 'react'
import { useAuth } from '../context/AuthContext';
import { Navigate } from "react-router";
const DashboardPage = () => {

    const { user, loading, isAuthenticated } = useAuth();

    if (loading) {
        return <div>Loading dashboard...</div>;
    }

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }
  return (
    <div className="p-6">
            <h1 className="text-2xl font-bold">
                Welcome to SeamLess
            </h1>

            <p>User ID: {user.userId}</p>
            <p>Tenant ID: {user.tenantId}</p>
            <p>Tenant: {user.tenant}</p>
            <p>user: {user.username}</p>



            <p>Roles: {user.roles?.join(', ')}</p>

           
        </div>
  )
}

export default DashboardPage