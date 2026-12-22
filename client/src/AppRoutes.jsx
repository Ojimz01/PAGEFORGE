import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import { ToastProvider } from './components/admin/AdminToast'
import App from './App.jsx'
import PublicPage from './pages/PublicPage.jsx'
import './admin.css'

function lazyWithRetry(factory, name) {
  return lazy(async () => {
    try {
      const mod = await factory()
      try {
        sessionStorage.removeItem(`pageforge:chunk-retry:${name}`)
      } catch {
        // Ignore storage access issues.
      }
      return mod
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      const isChunkError = /Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(message)
      if (isChunkError) {
        try {
          const key = `pageforge:chunk-retry:${name}`
          if (!sessionStorage.getItem(key)) {
            sessionStorage.setItem(key, '1')
            window.location.reload()
            return new Promise(() => {})
          }
          sessionStorage.removeItem(key)
        } catch {
          // Fall through to the original error.
        }
      }
      console.error(`PAGEFORGE failed to load ${name}:`, error)
      throw error
    }
  })
}

// Admin views (and their Neon auth client) are loaded only on /admin routes.
// This keeps public pages independent of authentication initialization.
const AdminRouteGate = lazyWithRetry(() => import('./components/AdminRouteGate'), 'AdminRouteGate')
const AdminDashboard = lazyWithRetry(() => import('./pages/AdminDashboard'), 'AdminDashboard')
const AdminLogin = lazyWithRetry(() => import('./pages/AdminLogin'), 'AdminLogin')
const VisualEditor = lazyWithRetry(() => import('./pages/VisualEditor'), 'VisualEditor')
const MediaLibrary = lazyWithRetry(() => import('./pages/MediaLibrary'), 'MediaLibrary')
const AdminSettings = lazyWithRetry(() => import('./pages/AdminSettings'), 'AdminSettings')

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
