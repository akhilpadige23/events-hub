import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationsProvider } from './contexts/NotificationsContext';
import { ToastProvider } from './contexts/ToastContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ROLES } from './config/portal';

import { HomePage } from './pages/HomePage';
import { EventsPage } from './pages/EventsPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { AccessDeniedPage } from './pages/AccessDeniedPage';

import { StudentLoginPage } from './pages/auth/StudentLoginPage';
import { StudentSignupPage } from './pages/auth/StudentSignupPage';
import { HostLoginPage } from './pages/auth/HostLoginPage';
import { HostSignupPage } from './pages/auth/HostSignupPage';
import { CheckEmailPage } from './pages/auth/CheckEmailPage';
import { AuthCallbackPage } from './pages/auth/AuthCallbackPage';

import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { StudentPassesPage } from './pages/student/StudentPassesPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';

import { HostPendingPage } from './pages/host/HostPendingPage';
import { HostDashboardPage } from './pages/host/HostDashboardPage';
import { HostEventsPage } from './pages/host/HostEventsPage';
import { HostEventFormPage } from './pages/host/HostEventFormPage';
import { HostEventRegistrationsPage } from './pages/host/HostEventRegistrationsPage';
import { HostProfilePage } from './pages/host/HostProfilePage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminHostsPage } from './pages/admin/AdminHostsPage';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <NotificationsProvider>
            <Routes>
            {/* Public routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventDetailsPage />} />
            <Route path="/access-denied" element={<AccessDeniedPage />} />

            {/* Separate Student Auth Entry Points */}
            <Route path="/student/login" element={<StudentLoginPage />} />
            <Route path="/student/signup" element={<StudentSignupPage />} />

            {/* Separate Host Auth Entry Points */}
            <Route path="/host/login" element={<HostLoginPage />} />
            <Route path="/host/signup" element={<HostSignupPage />} />

            {/* Email Confirmation Flow */}
            <Route path="/check-email" element={<CheckEmailPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />

            {/* Legacy shortcuts */}
            <Route path="/login" element={<Navigate to="/student/login" replace />} />
            <Route path="/signup" element={<Navigate to="/student/signup" replace />} />

            {/* Protected Student Portal */}
            <Route
              path="/student/dashboard"
              element={
                <ProtectedRoute allowedRoles={[ROLES.STUDENT]} redirectUnauthTo="/student/login">
                  <StudentDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/passes"
              element={
                <ProtectedRoute allowedRoles={[ROLES.STUDENT]} redirectUnauthTo="/student/login">
                  <StudentPassesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/profile"
              element={
                <ProtectedRoute allowedRoles={[ROLES.STUDENT]} redirectUnauthTo="/student/login">
                  <StudentProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Pending Host Approval Route */}
            <Route
              path="/host/pending"
              element={
                <ProtectedRoute allowedRoles={[ROLES.HOST_PENDING]} redirectUnauthTo="/host/login">
                  <HostPendingPage />
                </ProtectedRoute>
              }
            />

            {/* Protected Approved Host Portal */}
            <Route
              path="/host/dashboard"
              element={
                <ProtectedRoute allowedRoles={[ROLES.HOST]} redirectUnauthTo="/host/login">
                  <HostDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/host/events"
              element={
                <ProtectedRoute allowedRoles={[ROLES.HOST]} redirectUnauthTo="/host/login">
                  <HostEventsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/host/events/new"
              element={
                <ProtectedRoute allowedRoles={[ROLES.HOST]} redirectUnauthTo="/host/login">
                  <HostEventFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/host/events/:id/edit"
              element={
                <ProtectedRoute allowedRoles={[ROLES.HOST]} redirectUnauthTo="/host/login">
                  <HostEventFormPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/host/events/:id/registrations"
              element={
                <ProtectedRoute allowedRoles={[ROLES.HOST]} redirectUnauthTo="/host/login">
                  <HostEventRegistrationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/host/profile"
              element={
                <ProtectedRoute allowedRoles={[ROLES.HOST]} redirectUnauthTo="/host/login">
                  <HostProfilePage />
                </ProtectedRoute>
              }
            />

            {/* Protected Admin Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]} redirectUnauthTo="/host/login">
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/hosts"
              element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]} redirectUnauthTo="/host/login">
                  <AdminHostsPage />
                </ProtectedRoute>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </NotificationsProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
