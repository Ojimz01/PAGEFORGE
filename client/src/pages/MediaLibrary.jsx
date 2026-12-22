import { useMemo, useState } from 'react'
import AdminFrame from '../components/admin/AdminFrame'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import { useToast } from '../components/admin/AdminToast'
import { apiRequest, isConfigError } from '../api'
import { useAdminState } from '../cms/useAdminState'
import { asImage } from '../cms/CmsProvider'
import { configHint, contentLabel, formatDate, getErrorMessage } from '../cms/adminHelpers'

const ACCEPTED = 'image/png,image/jpeg,image/webp,image/gif,image/avif'

function readAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Could not read this file.'))
    reader.readAsDataURL(file)
  })
}

function formatSize(bytes) {
  if (!bytes) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export default function MediaLibrary() {
  const { notify } = useToast()
  const { state, loading, error, configError, refresh } = useAdminState()
  const [busy, setBusy] = useState('')
  const [altText, setAltText] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [assignTarget, setAssignTarget] = useState('')
  const [confirm, setConfirm] = useState(null)

  const selected = state.media.find((item) => item.id === selectedId) || null
  const imageFields = useMemo(
    () => state.content.filter((item) => item.type === 'image'),
    [state.content],
  )

  function findReferences(url) {
    return state.content.filter((item) => {
      const image = asImage(item.value)
      return image?.url === url
    })
  }

  async function uploadFile(file, { alt = '' } = {}) {
    if (!file) return null
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Image must be smaller than 5 MB.')
    }
    if (!ACCEPTED.split(',').includes(file.type)) {
      throw new Error('Only PNG, JPEG, WebP, GIF and AVIF images are allowed.')
    }
    const data = await readAsDataUrl(file)
    const result = await apiRequest('/admin/media', {
      method: 'POST',
      body: { data, contentType: file.type, fileName: file.name, alt: alt || file.name },
    })
    const media = result?.media
    if (!media?.id) throw new Error('Image upload completed but the server response was incomplete. Refresh and try again.')
    return media
  }

  async function handleUpload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy('upload')
    try {
      const media = await uploadFile(file, { alt: altText })
      setSelectedId(media.id)
      setAltText('')
      notify('Image uploaded to Neon Object Storage.')
      refresh()
    } catch (err) {
      notify(getErrorMessage(err) + configHint(isConfigError(err)), 'error')
    } finally {
      setBusy('')
    }
  }

  async function handleReplace(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !selected) return
    setBusy('replace')
    try {
      const replacement = await uploadFile(file, { alt: selected.alt || '' })
      const references = findReferences(selected.url)
      for (const item of references) {
        await apiRequest(`/admin/content/${item.id}`, {
          method: 'PATCH',
          body: { value: { url: replacement.url, alt: selected.alt || item.metadata?.alt || '' } },
        })
      }
      await apiRequest(`/admin/media/${selected.id}`, { method: 'DELETE' })
      setSelectedId(replacement.id)
      notify(
        references.length > 0
          ? `Image replaced and updated in ${references.length} content item(s). Publish the page to update visitors.`
          : 'Image replaced.',
      )
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
      refresh()
    } finally {
      setBusy('')
    }
  }

  async function handleAssign() {
    if (!selected || !assignTarget) return
    setBusy('assign')
    try {
      const target = state.content.find((item) => item.id === assignTarget)
      if (!target) throw new Error('Selected content item was not found.')
      await apiRequest(`/admin/content/${target.id}`, {
        method: 'PATCH',
        body: { value: { url: selected.url, alt: selected.alt || selected.fileName } },
      })
      notify(`Assigned to “${contentLabel(target)}”. Publish the page to update visitors.`)
      setAssignTarget('')
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setBusy('')
    }
  }

  async function handleDelete() {
    if (!selected) return
    setBusy('confirm')
    try {
      const references = findReferences(selected.url)
      for (const item of references) {
        await apiRequest(`/admin/content/${item.id}`, { method: 'DELETE' })
      }
      await apiRequest(`/admin/media/${selected.id}`, { method: 'DELETE' })
      setConfirm(null)
      setSelectedId('')
      notify(
        references.length > 0
          ? 'Image and its content field(s) removed. Publish the affected page(s) to update visitors.'
          : 'Image removed from storage.',
      )
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setBusy('')
    }
  }

  return (
    <AdminFrame title="Media library" current="media">
      <div className="admin-content-head admin-content-head-row">
        <div>
          <span className="admin-kicker">Image management</span>
          <h1>Upload, preview and assign images.</h1>
          <p>Images are stored in Neon Object Storage and served through a public read-only media proxy.</p>
        </div>
        <div className="admin-head-actions">
          <button className="admin-button admin-button-outline" type="button" onClick={refresh} disabled={loading}>Refresh</button>
        </div>
      </div>

      {error && (
        <div className="admin-alert admin-alert-error" role="alert">
          <strong>Media library could not be loaded.</strong>
          <p>{error}{configHint(configError)}</p>
          <button className="admin-button admin-button-outline" type="button" onClick={refresh}>Try again</button>
        </div>
      )}

      <section className="admin-section admin-upload-panel">
        <h2>Upload an image</h2>
        <p className="admin-muted">PNG, JPEG, WebP, GIF or AVIF · maximum 5 MB</p>
        <div className="admin-upload-row">
          <label className="admin-field">
            <span>Alt text (optional)</span>
            <input type="text" value={altText} onChange={(event) => setAltText(event.target.value)} placeholder="Describe the image" />
          </label>
          <label className={`admin-button admin-button-primary admin-file-button ${busy === 'upload' ? 'disabled' : ''}`}>
            {busy === 'upload' ? 'Uploading…' : 'Choose image to upload'}
            <input type="file" accept={ACCEPTED} onChange={handleUpload} disabled={Boolean(busy)} hidden />
          </label>
        </div>
      </section>

      <div className="admin-media-layout">
        <section className="admin-section">
          <div className="admin-section-head"><h2>Library ({state.media.length})</h2></div>
          {loading && state.media.length === 0 ? (
            <div className="admin-loading" role="status">Loading images…</div>
          ) : state.media.length === 0 ? (
            <div className="admin-empty">
              <h3>No images yet</h3>
              <p>Upload an image to use it in your website content.</p>
            </div>
          ) : (
            <div className="admin-media-grid">
              {state.media.map((media) => (
                <button
                  type="button"
                  key={media.id}
                  className={`admin-media-card ${selected?.id === media.id ? 'selected' : ''}`}
                  onClick={() => setSelectedId(media.id)}
                >
                  <img src={media.url} alt={media.alt || media.fileName} loading="lazy" />
                  <span className="admin-media-name">{media.fileName}</span>
                  <span className="admin-media-meta">{formatSize(media.sizeBytes)} · {formatDate(media.createdAt)}</span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="admin-section">
          <div className="admin-section-head"><h2>Image details</h2></div>
          {!selected ? (
            <div className="admin-empty admin-empty-compact">Select an image to preview, replace or assign it.</div>
          ) : (
            <div className="admin-media-details">
              <div className="admin-media-preview">
                <img src={selected.url} alt={selected.alt || selected.fileName} />
              </div>
              <dl className="admin-detail-list">
                <div><dt>File</dt><dd>{selected.fileName}</dd></div>
                <div><dt>Alt text</dt><dd>{selected.alt || '—'}</dd></div>
                <div><dt>Size</dt><dd>{formatSize(selected.sizeBytes)}</dd></div>
                <div><dt>Type</dt><dd>{selected.contentType}</dd></div>
                <div><dt>Uploaded</dt><dd>{formatDate(selected.createdAt)}</dd></div>
                <div><dt>Used in</dt><dd>{findReferences(selected.url).length} content item(s)</dd></div>
              </dl>

              <div className="admin-form">
                <label className="admin-field">
                  <span>Assign to an image field</span>
                  <select value={assignTarget} onChange={(event) => setAssignTarget(event.target.value)}>
                    <option value="">Choose a content field…</option>
                    {imageFields.map((item) => (
                      <option key={item.id} value={item.id}>
                        {state.pages.find((p) => p.id === item.pageId)?.title || 'Page'} · {contentLabel(item)}
                      </option>
                    ))}
                  </select>
                </label>
                {imageFields.length === 0 && (
                  <p className="admin-hint">Add an image content field in the Visual editor first.</p>
                )}
                <button className="admin-button admin-button-primary" type="button" disabled={!assignTarget || Boolean(busy)} onClick={handleAssign}>
                  {busy === 'assign' ? 'Assigning…' : 'Assign to content'}
                </button>
              </div>

              <div className="admin-media-actions">
                <label className={`admin-button admin-button-outline admin-file-button ${busy === 'replace' ? 'disabled' : ''}`}>
                  {busy === 'replace' ? 'Replacing…' : 'Replace image'}
                  <input type="file" accept={ACCEPTED} onChange={handleReplace} disabled={Boolean(busy)} hidden />
                </label>
                <button className="admin-button admin-button-ghost admin-danger-text" type="button" onClick={() => setConfirm({ kind: 'delete' })} disabled={Boolean(busy)}>
                  Remove image
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(confirm)}
        title="Remove this image?"
        message={
          selected && findReferences(selected.url).length > 0
            ? `This image is used in ${findReferences(selected.url).length} content item(s). Removing it also deletes those content fields and the file from storage.`
            : 'This permanently deletes the image from Neon Object Storage.'
        }
        confirmLabel="Remove image"
        busy={busy === 'confirm'}
        onConfirm={handleDelete}
        onCancel={() => setConfirm(null)}
      />
    </AdminFrame>
  )
}
