import { Navigate, useLocation } from 'react-router-dom'
import { authClient, isAdminUser } from '../auth'

function AdminRouteGate({ children }) {
  const location = useLocation()

  if (!authClient) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname, reason: 'auth-not-configured' }}
      />
    )
  }

  return (
    <AuthenticatedAdminRouteGate from={location.pathname}>
      {children}
    </AuthenticatedAdminRouteGate>
  )
}

function AuthenticatedAdminRouteGate({ children, from }) {
  const session = authClient.useSession()

  if (session.isPending) {
    return (
      <main className="admin-page admin-auth-status" role="status" aria-live="polite">
        Verifying administrator access…
      </main>
    )
  }

  if (session.error) {
    return <Navigate to="/admin/login" replace state={{ from, reason: 'session-error' }} />
  }

  if (!isAdminUser(session.data?.user)) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{
          from,
          reason: session.data?.user ? 'not-authorized' : 'signed-out',
        }}
      />
    )
  }

  return children
}

export default AdminRouteGate
