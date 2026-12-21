import { Link, useLocation } from 'react-router-dom'

function AdminLogin() {
  const location = useLocation()
  const attempted = location.state?.from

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
            The administrator area is being prepared. Authentication will be added in the next stage,
            together with server-side permission checks for every protected action.
          </p>
          <p className="admin-login-foot">PAGEFORGE · Visual CMS for existing websites</p>
        </div>

        <div className="admin-login-card">
          <div className="admin-login-card-head">
            <span className="admin-step">Stage 2</span>
            <h2>Administrator login is not enabled yet</h2>
            <p>
              No sign-in form is shown because no authentication service is connected. This avoids
              presenting a control that would not actually work.
            </p>
          </div>

          {attempted && (
            <p className="admin-login-redirect" role="status">
              Access to <strong>{attempted}</strong> requires administrator authentication. The
              dashboard and editor are currently gated to the login shell.
            </p>
          )}

          <div className="admin-notice">
            <p className="admin-notice-title">Ready in this stage</p>
            <ul className="admin-notice-list">
              <li>Public landing page available at the root route.</li>
              <li>Admin login, dashboard and editor routes resolve correctly.</li>
              <li>Protected routes redirect to this shell until authentication exists.</li>
            </ul>
          </div>

          <Link className="admin-button admin-button-primary" to="/">
            Return to landing page
          </Link>
        </div>
      </section>
    </main>
  )
}

export default AdminLogin
