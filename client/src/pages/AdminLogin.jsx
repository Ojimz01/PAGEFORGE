import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { authClient, authConfigError, isAdminUser } from '../auth'

function AdminLoginLayout({ children }) {
  return (
    <main className="admin-page admin-login-page">
      <section className="admin-login-panel" aria-labelledby="admin-login-title">
        <div className="admin-login-brand">
          <Link className="admin-brand" to="/" aria-label="PAGEFORGE home">
            <span className="admin-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 48 46" fill="none">
                <path d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" fill="currentColor" />
              </svg>
            </span>
            <span className="admin-brand-name">PAGEFORGE</span>
          </Link>

          <span className="admin-kicker">Administration</span>
          <h1 className="admin-title" id="admin-login-title">
            Content control,<br />
            without code.
          </h1>
          <p className="admin-lead">
            Sign in with the authorized Google account to access the PAGEFORGE admin workspace.
          </p>
          <p className="admin-login-foot">PAGEFORGE · Visual CMS for existing websites</p>
        </div>

        <div className="admin-login-card">{children}</div>
      </section>
    </main>
  )
}

function getErrorMessage(error, fallback) {
  return error instanceof Error && error.message ? error.message : fallback
}

function AdminLogin() {
  const location = useLocation()
  const attempted = location.state?.from
  const reason = location.state?.reason

  if (!authClient) {
    return (
      <AdminLoginLayout>
        <div className="admin-login-card-head">
          <span className="admin-step">Configuration required</span>
          <h2>Admin sign-in is unavailable</h2>
          <p role="alert">
            {authConfigError === 'Missing VITE_NEON_AUTH_URL.'
              ? 'Set the VITE_NEON_AUTH_URL environment variable to this project’s Managed Better Auth URL value (the URL only) before signing in.'
              : 'The VITE_NEON_AUTH_URL environment variable is misconfigured. Set it to the Managed Better Auth URL value only (not the full KEY=VALUE line), then redeploy.'}
          </p>
        </div>
        <Link className="admin-button admin-button-primary" to="/">
          Return to landing page
        </Link>
      </AdminLoginLayout>
    )
  }

  return <ConfiguredAdminLogin attempted={attempted} reason={reason} />
}

function ConfiguredAdminLogin({ attempted, reason }) {
  const location = useLocation()
  const session = authClient.useSession()
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [error, setError] = useState('')
  const requestedPath = location.state?.from
  const destination = requestedPath === '/admin/editor' ? requestedPath : '/admin'

  if (isAdminUser(session.data?.user)) {
    return <Navigate to={destination} replace />
  }

  async function handleGoogleSignIn() {
    setError('')
    setIsSigningIn(true)

    try {
      const result = await authClient.signIn.social({
        provider: 'google',
        callbackURL: new URL(destination, window.location.origin).toString(),
      })

      if (result?.error) {
        setError(result.error.message || 'Google sign-in could not be started.')
      }
    } catch (signInError) {
      setError(getErrorMessage(signInError, 'Google sign-in could not be started.'))
    } finally {
      setIsSigningIn(false)
    }
  }

  async function handleSignOut() {
    setError('')
    setIsSigningOut(true)

    try {
      const result = await authClient.signOut()
      if (result?.error) {
        setError(result.error.message || 'The current account could not be signed out.')
      }
    } catch (signOutError) {
      setError(getErrorMessage(signOutError, 'The current account could not be signed out.'))
    } finally {
      setIsSigningOut(false)
    }
  }

  return (
    <AdminLoginLayout>
      <div className="admin-login-card-head">
        <span className="admin-step">Administrator access</span>
        <h2>Sign in with Google</h2>
        <p>Only the authorized and verified administrator account can access the PAGEFORGE admin workspace.</p>
      </div>

      {attempted && (
        <p className="admin-login-redirect" role="status">
          Access to <strong>{attempted}</strong> requires an authorized administrator session.
        </p>
      )}

      {reason === 'not-authorized' && (
        <p className="admin-auth-message" role="alert">
          This Google account is not authorized. Sign out and sign in with the authorized administrator account.
        </p>
      )}
      {reason === 'session-error' && (
        <p className="admin-auth-message" role="alert">
          Your administrator session could not be verified. Try signing in again.
        </p>
      )}
      {session.error && (
        <p className="admin-auth-message" role="alert">
          {getErrorMessage(session.error, 'The authentication service could not be reached.')}
        </p>
      )}
      {error && <p className="admin-auth-message" role="alert">{error}</p>}

      {session.data?.user ? (
        <div className="admin-login-actions">
          <p className="admin-current-account">
            Signed in as <strong>{session.data.user.email}</strong>
          </p>
          <button
            className="admin-button admin-button-outline"
            type="button"
            onClick={handleSignOut}
            disabled={isSigningOut}
          >
            {isSigningOut ? 'Signing out…' : 'Sign out and switch account'}
          </button>
        </div>
      ) : (
        <button
          className="admin-button admin-button-primary"
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isSigningIn || session.isPending}
        >
          {isSigningIn ? 'Connecting to Google…' : 'Continue with Google'}
        </button>
      )}

      <Link className="admin-topbar-link admin-login-home-link" to="/">
        Return to landing page
      </Link>
    </AdminLoginLayout>
  )
}

export default AdminLogin
