import { Navigate, useLocation } from 'react-router-dom'

/**
 * Stage 1 access gate.
 *
 * Authentication is intentionally not implemented yet. Until Stage 2 adds a
 * real session, protected admin routes cannot be entered, so they redirect to
 * the login shell with the attempted destination recorded in router state.
 */
function AdminRouteGate({ children }) {
  const location = useLocation()

  return (
    <Navigate
      to="/admin/login"
      replace
      state={{ from: location.pathname, reason: 'authentication-pending' }}
    />
  )
}

export default AdminRouteGate
