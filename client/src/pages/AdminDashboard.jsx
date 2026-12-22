import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AdminFrame from '../components/admin/AdminFrame'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import { useToast } from '../components/admin/AdminToast'
import { apiRequest, isConfigError } from '../api'
import { useAdminState } from '../cms/useAdminState'
import { configHint, contentLabel, formatDate, getErrorMessage } from '../cms/adminHelpers'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const { notify } = useToast()
  const { state, loading, error, configError, refresh } = useAdminState()
  const [busyId, setBusyId] = useState('')
  const [confirm, setConfirm] = useState(null)

  const contentByPage = useMemo(() => {
    const map = new Map()
    for (const item of state.content) {
      if (!map.has(item.pageId)) map.set(item.pageId, [])
      map.get(item.pageId).push(item)
    }
    return map
  }, [state.content])

  const recentChanges = useMemo(
    () => [...state.content].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 6),
    [state.content],
  )

  const pageTitle = (pageId) => state.pages.find((p) => p.id === pageId)?.title || 'Page'

  async function runAction(path, method, successMessage) {
    setBusyId(path)
    try {
      await apiRequest(path, { method })
      notify(successMessage)
      refresh()
    } catch (err) {
      notify(getErrorMessage(err) + configHint(isConfigError(err)), 'error')
    } finally {
      setBusyId('')
    }
  }

  async function handleConfirm() {
    if (!confirm) return
    const { kind, page } = confirm
    setBusyId('confirm')
    try {
      if (kind === 'delete') {
        await apiRequest(`/admin/pages/${page.id}`, { method: 'DELETE' })
        notify(`Deleted “${page.title}”.`)
      } else if (kind === 'unpublish') {
        await apiRequest(`/admin/pages/${page.id}/unpublish`, { method: 'POST' })
        notify(`Unpublished “${page.title}”. Visitors can no longer see it.`)
      }
      setConfirm(null)
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setBusyId('')
    }
  }

  const stats = [
    { label: 'Pages', value: state.stats.pages, hint: `${state.stats.publishedPages} published` },
    { label: 'Content items', value: state.stats.contentItems, hint: 'Across all pages' },
    { label: 'Unpublished changes', value: state.stats.unpublishedChanges, hint: 'Drafts awaiting publish' },
    { label: 'Media assets', value: state.stats.media, hint: 'Stored in Neon' },
  ]

  return (
    <AdminFrame title="Overview" current="dashboard">
      <div className="admin-content-head admin-content-head-row">
        <div>
          <span className="admin-kicker">Administration dashboard</span>
          <h1>Content operations, in one place.</h1>
          <p>Manage pages, content, images and publishing. Changes go live when you publish.</p>
        </div>
        <div className="admin-head-actions">
          <button className="admin-button admin-button-outline" type="button" onClick={refresh} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <Link className="admin-button admin-button-primary" to="/admin/editor">
            Open visual editor
          </Link>
        </div>
      </div>

      {error && (
        <div className="admin-alert admin-alert-error" role="alert">
          <strong>CMS data could not be loaded.</strong>
          <p>{error}{configHint(configError)}</p>
          <button className="admin-button admin-button-outline" type="button" onClick={refresh}>
            Try again
          </button>
        </div>
      )}

      {loading && !state.pages.length ? (
        <div className="admin-loading" role="status">Loading website content from Neon…</div>
      ) : (
        <>
          <div className="admin-stat-grid">
            {stats.map((stat) => (
              <div className="admin-stat" key={stat.label}>
                <span className="admin-stat-label">{stat.label}</span>
                <strong className="admin-stat-value">{stat.value}</strong>
                <span className="admin-stat-hint">{stat.hint}</span>
              </div>
            ))}
          </div>

          {state.websites[0] && (
            <section className="admin-section">
              <div className="admin-section-head">
                <h2>Connected website</h2>
                <Link className="admin-topbar-link" to="/admin/settings">Manage settings</Link>
              </div>
              <div className="admin-card admin-website-card">
                <div>
                  <h3>{state.websites[0].name}</h3>
                  <p>{state.websites[0].description || 'No description set.'}</p>
                  <a className="admin-inline-link" href={state.websites[0].url} target="_blank" rel="noreferrer">
                    {state.websites[0].url}
                  </a>
                </div>
                <span className="admin-badge admin-badge-published">{state.websites[0].status}</span>
              </div>
            </section>
          )}

          <section className="admin-section">
            <div className="admin-section-head">
              <div>
                <h2>Pages</h2>
                <p>Create, edit, publish or remove website pages.</p>
              </div>
              <Link className="admin-button admin-button-primary" to="/admin/editor?new=1">
                New page
              </Link>
            </div>

            {state.pages.length === 0 ? (
              <div className="admin-empty">
                <h3>No pages yet</h3>
                <p>Create your first page to start adding content.</p>
                <Link className="admin-button admin-button-primary" to="/admin/editor?new=1">Create a page</Link>
              </div>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Page</th>
                      <th>URL</th>
                      <th>Status</th>
                      <th>Content</th>
                      <th>Updated</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.pages.map((page) => {
                      const items = contentByPage.get(page.id) || []
                      const pending = items.filter((item) => item.hasUnpublishedChanges).length
                      return (
                        <tr key={page.id}>
                          <td><strong>{page.title}</strong>{page.slug === 'home' && <span className="admin-tag">Home</span>}</td>
                          <td><code>/p/{page.slug}</code></td>
                          <td>
                            <span className={`admin-badge ${page.status === 'published' ? 'admin-badge-published' : 'admin-badge-draft'}`}>
                              {page.status}
                            </span>
                            {pending > 0 && <span className="admin-pending">{pending} pending</span>}
                          </td>
                          <td>{items.length}</td>
                          <td>{formatDate(page.updatedAt)}</td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                className="admin-button admin-button-small admin-button-outline"
                                type="button"
                                onClick={() => navigate(`/admin/editor?page=${page.id}`)}
                              >
                                Edit
                              </button>
                              {page.status === 'published' && (
                                <Link className="admin-button admin-button-small admin-button-ghost" to={`/p/${page.slug}`} target="_blank" rel="noreferrer">
                                  Preview
                                </Link>
                              )}
                              {page.status === 'published' ? (
                                <button
                                  className="admin-button admin-button-small admin-button-ghost"
                                  type="button"
                                  disabled={busyId === page.id}
                                  onClick={() => setConfirm({ kind: 'unpublish', page })}
                                >
                                  Unpublish
                                </button>
                              ) : (
                                <button
                                  className="admin-button admin-button-small admin-button-primary"
                                  type="button"
                                  disabled={busyId === page.id}
                                  onClick={() => runAction(`/admin/pages/${page.id}/publish`, 'POST', `Published “${page.title}”.`)}
                                >
                                  Publish
                                </button>
                              )}
                              {page.slug !== 'home' && (
                                <button
                                  className="admin-button admin-button-small admin-button-ghost admin-danger-text"
                                  type="button"
                                  onClick={() => setConfirm({ kind: 'delete', page })}
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="admin-two-col">
            <section className="admin-section">
              <div className="admin-section-head"><h2>Quick actions</h2></div>
              <div className="admin-quick-list">
                <Link to="/admin/editor" className="admin-quick-item">
                  <strong>Edit homepage</strong>
                  <span>Change headings, descriptions, buttons and sections</span>
                </Link>
                <Link to="/admin/editor?new=1" className="admin-quick-item">
                  <strong>Create a page</strong>
                  <span>Add a new draft page and publish when ready</span>
                </Link>
                <Link to="/admin/media" className="admin-quick-item">
                  <strong>Manage images</strong>
                  <span>Upload, preview and assign images to content</span>
                </Link>
                <Link to="/admin/settings" className="admin-quick-item">
                  <strong>Website settings</strong>
                  <span>Update website name, URL and description</span>
                </Link>
              </div>
            </section>

            <section className="admin-section">
              <div className="admin-section-head"><h2>Recent changes</h2></div>
              {recentChanges.length === 0 ? (
                <div className="admin-empty admin-empty-compact">No content changes recorded yet.</div>
              ) : (
                <ul className="admin-recent-list">
                  {recentChanges.map((item) => (
                    <li key={item.id}>
                      <div>
                        <strong>{contentLabel(item)}</strong>
                        <span>{pageTitle(item.pageId)} · {item.key}</span>
                      </div>
                      <div className="admin-recent-meta">
                        {item.hasUnpublishedChanges && <span className="admin-badge admin-badge-draft">draft</span>}
                        <time>{formatDate(item.updatedAt)}</time>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm?.kind === 'delete' ? `Delete “${confirm?.page?.title || 'this page'}”?` : `Unpublish “${confirm?.page?.title || 'this page'}”?`}
        message={
          confirm?.kind === 'delete'
            ? 'This permanently deletes the page and all of its content from Neon. This cannot be undone.'
            : 'Visitors will no longer be able to view this page. Its draft content stays saved.'
        }
        confirmLabel={confirm?.kind === 'delete' ? 'Delete page' : 'Unpublish page'}
        busy={busyId === 'confirm'}
        onConfirm={handleConfirm}
        onCancel={() => setConfirm(null)}
      />
    </AdminFrame>
  )
}
