import { Link } from 'react-router-dom'

function NotFound() {
  return (
    <main className="admin-page admin-notfound">
      <div className="admin-notfound-inner">
        <p className="admin-notfound-code" aria-hidden="true">404</p>
        <span className="admin-kicker">Page not found</span>
        <h1 className="admin-title">This route does not exist.</h1>
        <p className="admin-lead">
          The page may have moved, or the address may be incomplete. The public landing page is still
          available at the root route.
        </p>
        <Link className="admin-button admin-button-primary" to="/">
          Back to PAGEFORGE
        </Link>
      </div>
    </main>
  )
}

export default NotFound
