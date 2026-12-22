import { useEffect, useState } from 'react'
import AdminFrame from '../components/admin/AdminFrame'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import { useToast } from '../components/admin/AdminToast'
import { apiRequest, isConfigError } from '../api'
import { useAdminState } from '../cms/useAdminState'
import { configHint, getErrorMessage } from '../cms/adminHelpers'

export default function AdminSettings() {
  const { notify } = useToast()
  const { state, loading, error, configError, refresh } = useAdminState()
  const [selectedId, setSelectedId] = useState('')
  const [form, setForm] = useState({ name: '', url: '', description: '', status: 'active' })
  const [showNew, setShowNew] = useState(false)
  const [newSite, setNewSite] = useState({ name: '', url: '', description: '' })
  const [busy, setBusy] = useState('')
  const [confirm, setConfirm] = useState(null)

  const selected = state.websites.find((site) => site.id === selectedId) || state.websites[0] || null

  useEffect(() => {
    if (selected) {
      setSelectedId(selected.id)
      setForm({
        name: selected.name,
        url: selected.url,
        description: selected.description || '',
        status: selected.status,
      })
    }
  }, [selected?.id, selected?.name, selected?.url, selected?.description, selected?.status])

  async function saveWebsite(event) {
    event.preventDefault()
    if (!selected) return
    setBusy('save')
    try {
      await apiRequest(`/admin/websites/${selected.id}`, {
        method: 'PATCH',
        body: {
          name: form.name,
          url: form.url,
          description: form.description,
          status: form.status,
        },
      })
      notify('Website settings saved to Neon.')
      refresh()
    } catch (err) {
      notify(getErrorMessage(err) + configHint(isConfigError(err)), 'error')
    } finally {
      setBusy('')
    }
  }

  async function createWebsite(event) {
    event.preventDefault()
    setBusy('create')
    try {
      const result = await apiRequest('/admin/websites', { method: 'POST', body: newSite })
      const website = result?.website
      if (!website?.id) throw new Error('The website was created but the server response was incomplete. Refresh and try again.')
      notify(`Added website “${website.name}”.`)
      setShowNew(false)
      setNewSite({ name: '', url: '', description: '' })
      setSelectedId(website.id)
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setBusy('')
    }
  }

  async function deleteWebsite() {
    if (!selected) return
    setBusy('confirm')
    try {
      await apiRequest(`/admin/websites/${selected.id}`, { method: 'DELETE' })
      notify(`Deleted website “${selected.name}”.`)
      setConfirm(null)
      setSelectedId('')
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <AdminFrame title="Settings" current="settings">
      <div className="admin-content-head admin-content-head-row">
        <div>
          <span className="admin-kicker">Website configuration</span>
          <h1>Manage your connected websites.</h1>
          <p>Update website identity and URL settings stored in Neon.</p>
        </div>
        <div className="admin-head-actions">
          <button className="admin-button admin-button-outline" type="button" onClick={refresh} disabled={loading}>Refresh</button>
          <button className="admin-button admin-button-primary" type="button" onClick={() => setShowNew(true)}>Add website</button>
        </div>
      </div>

      {error && (
        <div className="admin-alert admin-alert-error" role="alert">
          <strong>Settings could not be loaded.</strong>
          <p>{error}{configHint(configError)}</p>
          <button className="admin-button admin-button-outline" type="button" onClick={refresh}>Try again</button>
        </div>
      )}

      {loading && !state.websites.length ? (
        <div className="admin-loading" role="status">Loading website settings…</div>
      ) : (
        <div className="admin-two-col">
          <section className="admin-section">
            <div className="admin-section-head">
              <h2>Websites ({state.websites.length})</h2>
            </div>
            <ul className="admin-site-list">
              {state.websites.map((site) => (
                <li key={site.id}>
                  <button type="button" className={selected?.id === site.id ? 'selected' : ''} onClick={() => setSelectedId(site.id)}>
                    <strong>{site.name}</strong>
                    <span>{site.url}</span>
                    <span className={`admin-badge ${site.status === 'active' ? 'admin-badge-published' : 'admin-badge-draft'}`}>{site.status}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className="admin-section">
            <div className="admin-section-head"><h2>Edit website details</h2></div>
            {!selected ? (
              <div className="admin-empty admin-empty-compact">No website selected.</div>
            ) : (
              <form className="admin-form admin-card" onSubmit={saveWebsite}>
                <label className="admin-field">
                  <span>Website name</span>
                  <input type="text" required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </label>
                <label className="admin-field">
                  <span>Website URL</span>
                  <input type="url" required value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} />
                </label>
                <label className="admin-field">
                  <span>Description</span>
                  <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={500} />
                </label>
                <label className="admin-field">
                  <span>Status</span>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="active">Active (public)</option>
                    <option value="archived">Archived</option>
                  </select>
                </label>
                <div className="admin-modal-actions">
                  <button className="admin-button admin-button-primary" type="submit" disabled={busy === 'save'}>
                    {busy === 'save' ? 'Saving…' : 'Save settings'}
                  </button>
                  {state.websites.length > 1 && (
                    <button className="admin-button admin-button-ghost admin-danger-text" type="button" onClick={() => setConfirm({ kind: 'delete' })}>
                      Delete website
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>
        </div>
      )}

      {state.owner && (
        <section className="admin-section">
          <div className="admin-section-head"><h2>Administrator</h2></div>
          <div className="admin-card admin-owner-card">
            <div>
              <strong>{state.owner.fullName || 'Administrator'}</strong>
              <span>{state.owner.email}</span>
            </div>
            <span className="admin-badge admin-badge-published">{state.owner.role}</span>
          </div>
        </section>
      )}

      {showNew && (
        <div className="admin-modal-backdrop" role="presentation" onClick={() => !busy && setShowNew(false)}>
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="new-website-title" onClick={(e) => e.stopPropagation()}>
            <span className="admin-kicker">New website</span>
            <h2 id="new-website-title">Connect a website</h2>
            <form className="admin-form" onSubmit={createWebsite}>
              <label className="admin-field">
                <span>Website name</span>
                <input type="text" required maxLength={120} value={newSite.name} onChange={(e) => setNewSite({ ...newSite, name: e.target.value })} />
              </label>
              <label className="admin-field">
                <span>Website URL</span>
                <input type="url" required value={newSite.url} onChange={(e) => setNewSite({ ...newSite, url: e.target.value })} placeholder="https://example.com" />
              </label>
              <label className="admin-field">
                <span>Description (optional)</span>
                <textarea rows={3} value={newSite.description} onChange={(e) => setNewSite({ ...newSite, description: e.target.value })} />
              </label>
              <div className="admin-modal-actions">
                <button type="button" className="admin-button admin-button-outline" onClick={() => setShowNew(false)} disabled={Boolean(busy)}>Cancel</button>
                <button type="submit" className="admin-button admin-button-primary" disabled={busy === 'create'}>
                  {busy === 'create' ? 'Adding…' : 'Add website'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        title={`Delete “${selected?.name}”?`}
        message="This deletes the website and all of its pages and content from Neon. This cannot be undone."
        confirmLabel="Delete website"
        busy={busy === 'confirm'}
        onConfirm={deleteWebsite}
        onCancel={() => setConfirm(null)}
      />
    </AdminFrame>
  )
}
