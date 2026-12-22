import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import App from './App.jsx'
import './admin.css'

// Admin views (and their Neon auth client) are loaded only on /admin routes.
// This keeps the public homepage independent of authentication initialization.
const AdminRouteGate = lazy(() => import('./components/AdminRouteGate'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const AdminLogin = lazy(() => import('./pages/AdminLogin'))
const VisualEditor = lazy(() => import('./pages/VisualEditor'))

function AdminLoading() {
  return (
    <main className="admin-page admin-auth-status" role="status" aria-live="polite">
      Loading administrator workspace…
    </main>
  )
}

function ProtectedAdmin({ children }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<AdminLoading />}>
        <AdminRouteGate>{children}</AdminRouteGate>
      </Suspense>
    </ErrorBoundary>
  )
}

function AppRoutes() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<AdminLoading />}>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdmin>
                <AdminDashboard />
              </ProtectedAdmin>
            }
          />
          <Route
            path="/admin/editor"
            element={
              <ProtectedAdmin>
                <VisualEditor />
              </ProtectedAdmin>
            }
          />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  )
}

export default AppRoutes
