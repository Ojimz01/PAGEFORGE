import { Link } from 'react-router-dom'

const primaryNav = [
  { key: 'dashboard', label: 'Overview', to: '/admin' },
  { key: 'editor', label: 'Visual editor', to: '/admin/editor' },
]

const plannedNav = [
  { label: 'Websites', stage: 'Stage 3' },
  { label: 'Pages', stage: 'Stage 3' },
  { label: 'Media library', stage: 'Stage 6' },
  { label: 'Settings', stage: 'Stage 6' },
]

function BrandMark() {
  return (
    <Link className="admin-brand" to="/" aria-label="PAGEFORGE home">
      <span className="admin-brand-mark" aria-hidden="true">
        <svg viewBox="0 0 48 46" fill="none">
          <path d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" fill="currentColor" />
        </svg>
      </span>
      <span className="admin-brand-name">PAGEFORGE</span>
    </Link>
  )
}

function AdminFrame({ title, current, children }) {
  return (
    <div className="admin-page admin-frame">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-header">
          <BrandMark />
          <span className="admin-kicker">Administration shell</span>
        </div>

        <p className="admin-side-group-title">Workspace</p>
        <nav className="admin-nav-list" aria-label="Administration">
          {primaryNav.map((item) => (
            <Link
              key={item.key}
              className={`admin-nav-link ${current === item.key ? 'active' : ''}`}
              to={item.to}
              aria-current={current === item.key ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <p className="admin-side-group-title">Planned areas</p>
        <div className="admin-nav-list" aria-label="Planned administration areas">
          {plannedNav.map((item) => (
            <span className="admin-nav-item" key={item.label} aria-disabled="true">
              {item.label}
              <span className="admin-nav-tag">{item.stage}</span>
            </span>
          ))}
        </div>

        <p className="admin-sidebar-foot">
          Routing only in Stage 1. Authentication, content and publishing are not connected yet.
        </p>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-left">
            <span className="admin-topbar-title">{title}</span>
            <span className="admin-env">Stage 1 · Routing shell</span>
          </div>
          <Link className="admin-topbar-link" to="/">
            View public site
          </Link>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  )
}

export default AdminFrame
