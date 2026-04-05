import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Login from '../pages/Login'
import AdminDashboard from '../pages/admin/Dashboard'
import AdminUsers from '../pages/admin/Users'
import AdminClients from '../pages/admin/Clients'
import ManagerDashboard from '../pages/manager/Dashboard'
import ManagerReports from '../pages/manager/Reports'
import SupervisorDashboard from '../pages/supervisor/Dashboard'
import SupervisorReports from '../pages/supervisor/Reports'
import StaffCalendar from '../pages/staff/WeeklyCalendar'

const ProtectedRoute = ({ children, roles }: { children: React.JSX.Element, roles: string[] }) => {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary-800" />
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to="/login" replace />
  return children
}

const RoleRedirect = () => {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />

  const redirectMap: Record<string, string> = {
    ADMIN: '/admin',
    GERENTE: '/manager',
    SUPERVISOR: '/supervisor',
    STAFF: '/staff'
  }

  return <Navigate to={redirectMap[user.role] || '/login'} replace />
}

export const AppRouter = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<RoleRedirect />} />

        {/* Admin */}
        <Route path="/admin" element={
          <ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>
        } />
        <Route path="/admin/users" element={
          <ProtectedRoute roles={['ADMIN']}><AdminUsers /></ProtectedRoute>
        } />
        <Route path="/admin/clients" element={
          <ProtectedRoute roles={['ADMIN']}><AdminClients /></ProtectedRoute>
        } />

        {/* Gerente */}
        <Route path="/manager" element={
          <ProtectedRoute roles={['GERENTE']}><ManagerDashboard /></ProtectedRoute>
        } />
        <Route path="/manager/reports" element={
          <ProtectedRoute roles={['GERENTE']}><ManagerReports /></ProtectedRoute>
        } />

        {/* Supervisor */}
        <Route path="/supervisor" element={
          <ProtectedRoute roles={['SUPERVISOR']}><SupervisorDashboard /></ProtectedRoute>
        } />
        <Route path="/supervisor/reports" element={
          <ProtectedRoute roles={['SUPERVISOR']}><SupervisorReports /></ProtectedRoute>
        } />

        {/* Staff */}
        <Route path="/staff" element={
          <ProtectedRoute roles={['STAFF']}><StaffCalendar /></ProtectedRoute>
        } />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}