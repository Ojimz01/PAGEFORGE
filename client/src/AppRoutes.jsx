import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import { ToastProvider } from './components/admin/AdminToast'
import App from './App.jsx'
import PublicPage from './pages/PublicPage.jsx'
import './admin.css'

// Admin views (and their Neon auth client) are loaded only on /admin routes.
// This keeps public pages independent of authentication initialization.
const AdminRouteGate = lazy(() => import('./components/AdminRouteGate'))
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'))
const AdminLogin = lazy(() => import('./pages/AdminLogin'))
const VisualEditor = lazy(() => import('./pages/VisualEditor'))
const MediaLibrary = lazy(() => import('./pages/MediaLibrary'))
const AdminSettings = lazy(() => import('./pages/AdminSettings'))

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
      <ToastProvider>
        <Suspense fallback={<AdminLoading />}>
          <Routes>
            <Route path="/" element={<App />} />
            <Route path="/p/:slug" element={<PublicPage />} />
            <Route
              path="/admin/login"
              element={
                <ErrorBoundary>
                  <Suspense fallback={<AdminLoading />}>
                    <AdminLogin />
                  </Suspense>
                </ErrorBoundary>
              }
            />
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
            <Route
              path="/admin/media"
              element={
                <ProtectedAdmin>
                  <MediaLibrary />
                </ProtectedAdmin>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedAdmin>
                  <AdminSettings />
                </ProtectedAdmin>
              }
            />
            <Route path="*" element={<App />} />
          </Routes>
        </Suspense>
      </ToastProvider>
    </ErrorBoundary>
  )
}

export default AppRoutes
