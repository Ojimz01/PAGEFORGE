import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AdminFrame from '../components/admin/AdminFrame'
import ConfirmDialog from '../components/admin/ConfirmDialog'
import { useToast } from '../components/admin/AdminToast'
import { apiRequest, isConfigError } from '../api'
import { useAdminState } from '../cms/useAdminState'
import { asImage, asText } from '../cms/CmsProvider'
import { configHint, contentLabel, contentSummary, getErrorMessage, humanizeKey } from '../cms/adminHelpers'

const CONTENT_TYPES = [
  { value: 'text', label: 'Text' },
  { value: 'rich_text', label: 'Paragraph' },
  { value: 'image', label: 'Image' },
  { value: 'link', label: 'Link' },
  { value: 'button', label: 'Button URL' },
  { value: 'price', label: 'Price' },
  { value: 'number', label: 'Number' },
  { value: 'video', label: 'Video URL' },
  { value: 'json', label: 'JSON' },
]

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
}

function valueToInput(type, value) {
  if (type === 'json') {
    try { return JSON.stringify(value ?? {}, null, 2) } catch { return '{}' }
  }
  if (type === 'image') {
    const image = asImage(value)
    return image?.url || ''
  }
  return asText(value)
}

function parseValue(type, input, altText = '') {
  if (type === 'number') {
    const num = Number(input)
    if (!Number.isFinite(num)) throw new Error('Enter a valid number.')
    return num
  }
  if (type === 'json') {
    try {
      const parsed = JSON.parse(input)
      if (!parsed || typeof parsed !== 'object') throw new Error('JSON must be an object or array.')
      return parsed
    } catch {
      throw new Error('Enter valid JSON (object or array).')
    }
  }
  if (type === 'image') {
    const url = String(input || '').trim()
    if (!url) throw new Error('Choose or upload an image first.')
    if (!/^(\/api\/public\/media\/[a-zA-Z0-9._/-]+|https?:\/\/)/.test(url)) {
      throw new Error('Image URL is not valid.')
    }
    return { url, alt: altText }
  }
  return String(input ?? '')
}

function toMetadataForm(metadata = {}) {
  return {
    label: metadata.label || '',
    section: metadata.section || '',
    order: metadata.order === undefined || metadata.order === null ? '' : String(metadata.order),
    alt: metadata.alt || '',
    visible: metadata.visible !== false,
  }
}

function fromMetadataForm(form) {
  const result = { ...form, visible: form.visible }
  if (form.label) {
    result.label = form.label.trim()
  } else {
    delete result.label
  }
  if (form.section) {
    result.section = form.section.trim()
  } else {
    delete result.section
  }
  if (form.alt) {
    result.alt = form.alt.trim()
  } else {
    delete result.alt
  }
  if (form.order === '' || form.order === undefined) {
    delete result.order
  } else {
    const order = Number(form.order)
    if (!Number.isInteger(order) || order < 0) throw new Error('Display order must be a whole number of 0 or more.')
    result.order = order
  }
  return result
}

export default function VisualEditor() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { notify } = useToast()
  const { state, loading, error, configError, refresh } = useAdminState()

  const [selectedPageId, setSelectedPageId] = useState(searchParams.get('page') || '')
  const [selectedContentId, setSelectedContentId] = useState('')
  const [valueInput, setValueInput] = useState('')
  const [metaForm, setMetaForm] = useState(toMetadataForm())
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState('')
  const [uploading, setUploading] = useState(false)
  const [showNewPage, setShowNewPage] = useState(searchParams.get('new') === '1')
  const [showEditPage, setShowEditPage] = useState(false)
  const [showNewContent, setShowNewContent] = useState(false)
  const [confirm, setConfirm] = useState(null)
  const [formError, setFormError] = useState('')

  const [newPage, setNewPage] = useState({ title: '', slug: '', description: '' })
  const [editPage, setEditPage] = useState({ title: '', slug: '', description: '' })
  const [newContent, setNewContent] = useState({ key: '', type: 'text', label: '', section: '', value: '' })

  const selectedPage = useMemo(
    () => state.pages.find((page) => page.id === selectedPageId) || state.pages[0] || null,
    [state.pages, selectedPageId],
  )

  const pageContent = useMemo(() => {
    if (!selectedPage) return []
    return state.content
      .filter((item) => item.pageId === selectedPage.id)
      .sort((a, b) => {
        const orderA = a.metadata?.order
        const orderB = b.metadata?.order
        if (orderA !== undefined && orderB !== undefined && orderA !== orderB) return orderA - orderB
        if (orderA !== undefined && orderB === undefined) return -1
        if (orderA === undefined && orderB !== undefined) return 1
        return a.key.localeCompare(b.key)
      })
  }, [state.content, selectedPage])

  const selectedItem = useMemo(
    () => pageContent.find((item) => item.id === selectedContentId) || pageContent[0] || null,
    [pageContent, selectedContentId],
  )

  const descriptionItem = pageContent.find((item) => item.key === 'page.description')

  useEffect(() => {
    if (!selectedPage) return
    if (selectedPage.id !== selectedPageId) {
      setSelectedPageId(selectedPage.id)
      setSearchParams({ page: selectedPage.id }, { replace: true })
    }
  }, [selectedPage, selectedPageId, setSearchParams])

  useEffect(() => {
    if (!selectedItem) {
      setSelectedContentId('')
      setValueInput('')
      setMetaForm(toMetadataForm())
      setDirty(false)
      return
    }
    setSelectedContentId(selectedItem.id)
    setValueInput(valueToInput(selectedItem.type, selectedItem.value))
    setMetaForm(toMetadataForm(selectedItem.metadata))
    setDirty(false)
    setFormError('')
  }, [selectedItem?.id, selectedItem?.value, selectedItem?.metadata, selectedItem?.type])

  useEffect(() => {
    if (selectedPage) {
      setEditPage({
        title: selectedPage.title,
        slug: selectedPage.slug === 'home' ? 'home' : selectedPage.slug,
        description: descriptionItem ? asText(descriptionItem.value) : '',
      })
    }
  }, [selectedPage?.id, selectedPage?.title, selectedPage?.slug, descriptionItem?.value])

  function selectItem(item) {
    setSelectedContentId(item.id)
    setValueInput(valueToInput(item.type, item.value))
    setMetaForm(toMetadataForm(item.metadata))
    setDirty(false)
    setFormError('')
  }

  function handleValueChange(next) {
    setValueInput(next)
    setDirty(true)
    setFormError('')
  }

  function handleMetaChange(field, next) {
    setMetaForm((current) => ({ ...current, [field]: next }))
    setDirty(true)
    setFormError('')
  }

  async function saveCurrentDraft() {
    if (!selectedItem) return null
    if (!dirty) return selectedItem
    setFormError('')
    setBusy('save')
    try {
      const metadata = fromMetadataForm(metaForm)
      const value = parseValue(selectedItem.type, valueInput, metadata.alt || selectedItem.metadata?.alt || '')
      const result = await apiRequest(`/admin/content/${selectedItem.id}`, {
        method: 'PATCH',
        body: { value, metadata },
      })
      const savedContent = result?.content
      if (!savedContent?.id) {
        throw new Error('Draft was saved but the server response was incomplete. Refresh and try again.')
      }
      notify('Draft saved to Neon.')
      setDirty(false)
      refresh()
      return savedContent
    } catch (err) {
      const message = getErrorMessage(err) + configHint(isConfigError(err))
      setFormError(message)
      notify(message, 'error')
      return null
    } finally {
      setBusy('')
    }
  }

  async function publishPage() {
    if (!selectedPage) return
    setBusy('publish')
    try {
      if (dirty) {
        const saved = await saveCurrentDraft()
        if (!saved) return
      }
      await apiRequest(`/admin/pages/${selectedPage.id}/publish`, { method: 'POST' })
      notify(`Published “${selectedPage.title}”. Public visitors now see the latest content.`)
      refresh()
    } catch (err) {
      notify(getErrorMessage(err) + configHint(isConfigError(err)), 'error')
    } finally {
      setBusy('')
    }
  }

  async function unpublishPage() {
    if (!selectedPage) return
    setBusy('confirm')
    try {
      await apiRequest(`/admin/pages/${selectedPage.id}/unpublish`, { method: 'POST' })
      notify(`Unpublished “${selectedPage.title}”.`)
      setConfirm(null)
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setBusy('')
    }
  }

  async function reorder(item, direction) {
    const index = pageContent.findIndex((entry) => entry.id === item.id)
    const swap = pageContent[index + direction]
    if (!swap) return
    setBusy(`reorder-${item.id}`)
    try {
      const itemOrder = item.metadata?.order
      const swapOrder = swap.metadata?.order
      const maxOrder = pageContent.reduce((max, entry) => Math.max(max, Number(entry.metadata?.order) || 0), 0)
      const nextItemOrder = itemOrder === undefined ? maxOrder + 1 : itemOrder
      const nextSwapOrder = swapOrder === undefined ? maxOrder + 2 : swapOrder
      await apiRequest(`/admin/content/${item.id}`, {
        method: 'PATCH',
        body: { metadata: { ...item.metadata, order: nextSwapOrder } },
      })
      await apiRequest(`/admin/content/${swap.id}`, {
        method: 'PATCH',
        body: { metadata: { ...swap.metadata, order: nextItemOrder } },
      })
      notify('Section order updated.')
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setBusy('')
    }
  }

  async function createPage(event) {
    event.preventDefault()
    setFormError('')
    setBusy('create-page')
    try {
      if (!state.websites[0]) throw new Error('No website is configured yet.')
      const result = await apiRequest('/admin/pages', {
        method: 'POST',
        body: {
          websiteId: state.websites[0].id,
          title: newPage.title,
          slug: newPage.slug || slugify(newPage.title),
        },
      })
      const page = result?.page
      if (!page?.id) {
        throw new Error('The page was created but the server response was incomplete. Refresh and try again.')
      }
      if (newPage.description.trim()) {
        await apiRequest('/admin/content', {
          method: 'POST',
          body: {
            pageId: page.id,
            key: 'page.description',
            type: 'text',
            value: newPage.description.trim(),
            metadata: { section: 'Page', label: 'Page description', order: 0 },
          },
        })
      }
      notify(`Created draft page “${page.title}”.`)
      setShowNewPage(false)
      setNewPage({ title: '', slug: '', description: '' })
      setSelectedPageId(page.id)
      setSearchParams({ page: page.id }, { replace: true })
      refresh()
    } catch (err) {
      const message = getErrorMessage(err) + configHint(isConfigError(err))
      setFormError(message)
      notify(message, 'error')
    } finally {
      setBusy('')
    }
  }

  async function savePageDetails(event) {
    event.preventDefault()
    setFormError('')
    setBusy('edit-page')
    try {
      const payload = { title: editPage.title }
      if (selectedPage.slug !== 'home' && editPage.slug !== selectedPage.slug) {
        payload.slug = editPage.slug
      }
      await apiRequest(`/admin/pages/${selectedPage.id}`, { method: 'PATCH', body: payload })

      const description = editPage.description.trim()
      if (descriptionItem) {
        await apiRequest(`/admin/content/${descriptionItem.id}`, {
          method: 'PATCH',
          body: { value: description },
        })
      } else if (description) {
        await apiRequest('/admin/content', {
          method: 'POST',
          body: {
            pageId: selectedPage.id,
            key: 'page.description',
            type: 'text',
            value: description,
            metadata: { section: 'Page', label: 'Page description', order: 0 },
          },
        })
      }
      notify('Page details saved.')
      setShowEditPage(false)
      refresh()
    } catch (err) {
      const message = getErrorMessage(err)
      setFormError(message)
      notify(message, 'error')
    } finally {
      setBusy('')
    }
  }

  async function createContent(event) {
    event.preventDefault()
    setFormError('')
    setBusy('create-content')
    try {
      const value = parseValue(newContent.type, newContent.value)
      const result = await apiRequest('/admin/content', {
        method: 'POST',
        body: {
          pageId: selectedPage.id,
          key: newContent.key,
          type: newContent.type,
          value,
          metadata: {
            label: newContent.label || humanizeKey(newContent.key),
            section: newContent.section || 'Custom',
            order: pageContent.reduce((max, entry) => Math.max(max, Number(entry.metadata?.order) || 0), 0) + 1,
          },
        },
      })
      const created = result?.content
      if (!created?.id) throw new Error('The content item was created but the server response was incomplete. Refresh and try again.')
      notify(`Added “${contentLabel(created)}”. Save and publish when ready.`)
      setShowNewContent(false)
      setNewContent({ key: '', type: 'text', label: '', section: '', value: '' })
      setSelectedContentId(created.id)
      refresh()
    } catch (err) {
      const message = getErrorMessage(err)
      setFormError(message)
      notify(message, 'error')
    } finally {
      setBusy('')
    }
  }

  async function deleteContent() {
    if (!selectedItem) return
    setBusy('confirm')
    try {
      await apiRequest(`/admin/content/${selectedItem.id}`, { method: 'DELETE' })
      notify(`Removed “${contentLabel(selectedItem)}”.`)
      setConfirm(null)
      setDirty(false)
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setBusy('')
    }
  }

  async function deletePage() {
    if (!selectedPage) return
    setBusy('confirm')
    try {
      await apiRequest(`/admin/pages/${selectedPage.id}`, { method: 'DELETE' })
      notify(`Deleted “${selectedPage.title}”.`)
      setConfirm(null)
      setSelectedPageId('')
      setSearchParams({}, { replace: true })
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setBusy('')
    }
  }

  async function uploadForField(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !selectedItem || selectedItem.type !== 'image') return
    if (file.size > 5 * 1024 * 1024) {
      notify('Image must be smaller than 5 MB.', 'error')
      return
    }
    setUploading(true)
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result)
        reader.onerror = () => reject(new Error('Could not read this file.'))
        reader.readAsDataURL(file)
      })
      const result = await apiRequest('/admin/media', {
        method: 'POST',
        body: { data, contentType: file.type, fileName: file.name, alt: metaForm.alt || file.name },
      })
      const uploaded = result?.media
      if (!uploaded?.url) throw new Error('Image upload completed but the server response was incomplete. Refresh and try again.')
      handleValueChange(uploaded.url)
      notify('Image uploaded. Click Save draft to attach it to this field.')
      refresh()
    } catch (err) {
      notify(getErrorMessage(err), 'error')
    } finally {
      setUploading(false)
    }
  }

  const previewItems = pageContent
    .filter((item) => item.metadata?.visible !== false)
    .map((item) => (item.id === selectedItem?.id && dirty
      ? { ...item, value: valueToInput(item.type, valueInput) || item.value, metadata: { ...item.metadata, ...metaForm } }
      : item))

  return (
    <AdminFrame title="Visual editor" current="editor">
      <div className="admin-content-head admin-content-head-row">
        <div>
          <span className="admin-kicker">Visual editing workspace</span>
          <h1>Edit what visitors see.</h1>
          <p>Select content, save a draft and publish when you are ready. Drafts stay private.</p>
        </div>
        <div className="admin-head-actions">
          <button className="admin-button admin-button-outline" type="button" onClick={refresh} disabled={loading}>
            Refresh
          </button>
          <button className="admin-button admin-button-outline" type="button" onClick={() => { setFormError(''); setShowEditPage(true) }} disabled={!selectedPage}>
            Page details
          </button>
          <button className="admin-button admin-button-outline" type="button" onClick={() => { setFormError(''); setShowNewPage(true) }}>
            New page
          </button>
          {selectedPage?.status === 'published' ? (
            <>
              <Link className="admin-button admin-button-outline" to={`/p/${selectedPage.slug}`} target="_blank" rel="noreferrer">
                View live
              </Link>
              <button className="admin-button admin-button-ghost" type="button" disabled={busy === 'confirm'} onClick={() => setConfirm({ kind: 'unpublish' })}>
                Unpublish
              </button>
            </>
          ) : null}
          <button className="admin-button admin-button-primary" type="button" disabled={!selectedPage || busy === 'publish'} onClick={publishPage}>
            {busy === 'publish' ? 'Publishing…' : 'Publish page'}
          </button>
        </div>
      </div>

      {error && (
        <div className="admin-alert admin-alert-error" role="alert">
          <strong>CMS data could not be loaded.</strong>
          <p>{error}{configHint(configError)}</p>
          <button className="admin-button admin-button-outline" type="button" onClick={refresh}>Try again</button>
        </div>
      )}

      {formError && <div className="admin-alert admin-alert-error" role="alert">{formError}</div>}

      {loading && !state.pages.length ? (
        <div className="admin-loading" role="status">Loading pages and content…</div>
      ) : state.pages.length === 0 ? (
        <div className="admin-empty">
          <h2>No pages yet</h2>
          <p>Create a page to start managing website content.</p>
          <button className="admin-button admin-button-primary" type="button" onClick={() => setShowNewPage(true)}>Create a page</button>
        </div>
      ) : (
        <>
          <div className="admin-editor-toolbar">
            <label className="admin-field-inline">
              <span>Editing page</span>
              <select
                value={selectedPage?.id || ''}
                onChange={(event) => {
                  setSelectedPageId(event.target.value)
                  setSearchParams({ page: event.target.value }, { replace: true })
                }}
              >
                {state.pages.map((page) => (
                  <option key={page.id} value={page.id}>{page.title} ({page.slug}) · {page.status}</option>
                ))}
              </select>
            </label>
            <div className="admin-editor-status">
              <span className={`admin-badge ${selectedPage.status === 'published' ? 'admin-badge-published' : 'admin-badge-draft'}`}>
                {selectedPage.status}
              </span>
              {pageContent.some((item) => item.hasUnpublishedChanges) && (
                <span className="admin-pending">{pageContent.filter((item) => item.hasUnpublishedChanges).length} unpublished changes</span>
              )}
            </div>
          </div>

          <div className="editor-shell">
            <aside className="editor-pane" aria-label="Page content structure">
              <div className="editor-pane-head">
                <p className="editor-pane-title">Content &amp; sections</p>
                <button className="admin-button admin-button-small admin-button-primary" type="button" onClick={() => { setFormError(''); setShowNewContent(true) }}>
                  + Add
                </button>
              </div>
              {pageContent.length === 0 ? (
                <p className="editor-empty-note">No content items on this page yet. Add text, images, links or sections.</p>
              ) : (
                <ul className="editor-tree">
                  {pageContent.map((item, index) => (
                    <li key={item.id} className={`editor-tree-item ${selectedItem?.id === item.id ? 'selected' : ''}`}>
                      <button type="button" className="editor-tree-main" onClick={() => selectItem(item)}>
                        <span className="editor-tree-section">{item.metadata?.section || humanizeKey(item.key.split('.')[0])}</span>
                        <span className="editor-tree-label">{contentLabel(item)}</span>
                        <span className="editor-tree-type">{item.type.replace('_', ' ')}</span>
                        {item.hasUnpublishedChanges && <span className="editor-tree-dot" title="Unpublished changes" aria-label="Unpublished changes" />}
                      </button>
                      <div className="editor-tree-controls">
                        <button type="button" title="Move up" aria-label={`Move ${contentLabel(item)} up`} disabled={index === 0 || Boolean(busy)} onClick={() => reorder(item, -1)}>↑</button>
                        <button type="button" title="Move down" aria-label={`Move ${contentLabel(item)} down`} disabled={index === pageContent.length - 1 || Boolean(busy)} onClick={() => reorder(item, 1)}>↓</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </aside>

            <section className="editor-canvas" aria-label="Live draft preview">
              <div className="editor-canvas-inner">
                <div className="editor-canvas-bar">
                  <span className="live-kicker">Draft preview · {selectedPage.title}</span>
                  <span className="editor-canvas-note">{selectedPage.status === 'published' ? 'Published version may differ' : 'Not published'}</span>
                </div>
                <div className="editor-preview-page">
                  <h2>{selectedPage.title}</h2>
                  {previewItems.length === 0 ? (
                    <p className="editor-canvas-note">Add content to see a live preview here.</p>
                  ) : (
                    previewItems.map((item) => {
                      const image = item.type === 'image' ? asImage(item.value) : null
                      return (
                        <div className={`editor-preview-item editor-preview-${item.type}`} key={item.id}>
                          <span className="editor-preview-label">{contentLabel(item)}</span>
                          {image ? (
                            <img src={image.url} alt={image.alt || contentLabel(item)} />
                          ) : item.type === 'link' || item.type === 'button' ? (
                            <span className="editor-preview-button">{asText(item.value) || 'No link set'}</span>
                          ) : (
                            <span className="editor-preview-value">{contentSummary(item) || 'Empty'}</span>
                          )}
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
            </section>

            <aside className="editor-pane editor-properties" aria-label="Content properties">
              <p className="editor-pane-title">Properties</p>
              {!selectedItem ? (
                <p className="editor-empty-note">Select a content item to edit it.</p>
              ) : (
                <>
                  <div className="editor-prop-head">
                    <strong>{contentLabel(selectedItem)}</strong>
                    <code>{selectedItem.key}</code>
                    <span className="editor-tree-type">{selectedItem.type.replace('_', ' ')}</span>
                  </div>

                  {selectedItem.type === 'image' && valueInput && (
                    <div className="editor-image-preview">
                      <img src={valueInput} alt={metaForm.alt || contentLabel(selectedItem)} />
                    </div>
                  )}

                  <div className="admin-form">
                    {selectedItem.type === 'image' ? (
                      <>
                        <label className="admin-field">
                          <span>Select an uploaded image</span>
                          <select value={valueInput} onChange={(event) => handleValueChange(event.target.value)}>
                            <option value="">Choose an image…</option>
                            {state.media.map((media) => (
                              <option key={media.id} value={media.url}>{media.fileName}</option>
                            ))}
                            {valueInput && !state.media.some((media) => media.url === valueInput) && (
                              <option value={valueInput}>Current image</option>
                            )}
                          </select>
                        </label>
                        <label className="admin-field">
                          <span>Or upload a new image (max 5 MB)</span>
                          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/avif" onChange={uploadForField} disabled={uploading} />
                        </label>
                        {uploading && <span className="admin-hint">Uploading image…</span>}
                      </>
                    ) : selectedItem.type === 'json' ? (
                      <label className="admin-field">
                        <span>JSON value</span>
                        <textarea rows={8} value={valueInput} onChange={(event) => handleValueChange(event.target.value)} />
                      </label>
                    ) : selectedItem.type === 'rich_text' || selectedItem.type === 'text' ? (
                      <label className="admin-field">
                        <span>Content</span>
                        <textarea
                          rows={selectedItem.type === 'rich_text' ? 6 : 3}
                          value={valueInput}
                          onChange={(event) => handleValueChange(event.target.value)}
                          maxLength={5000}
                        />
                      </label>
                    ) : (
                      <label className="admin-field">
                        <span>Value</span>
                        <input
                          type={selectedItem.type === 'number' ? 'number' : 'text'}
                          value={valueInput}
                          onChange={(event) => handleValueChange(event.target.value)}
                        />
                      </label>
                    )}

                    <label className="admin-field">
                      <span>Display label</span>
                      <input type="text" value={metaForm.label} onChange={(event) => handleMetaChange('label', event.target.value)} />
                    </label>
                    <label className="admin-field">
                      <span>Section</span>
                      <input type="text" value={metaForm.section} onChange={(event) => handleMetaChange('section', event.target.value)} placeholder="Hero, Features, Contact…" />
                    </label>
                    <div className="admin-field-row">
                      <label className="admin-field">
                        <span>Order</span>
                        <input type="number" min="0" value={metaForm.order} onChange={(event) => handleMetaChange('order', event.target.value)} placeholder="Auto" />
                      </label>
                      <label className="admin-checkbox">
                        <input type="checkbox" checked={metaForm.visible} onChange={(event) => handleMetaChange('visible', event.target.checked)} />
                        <span>Visible</span>
                      </label>
                    </div>
                    {selectedItem.type === 'image' && (
                      <label className="admin-field">
                        <span>Alt text</span>
                        <input type="text" value={metaForm.alt} onChange={(event) => handleMetaChange('alt', event.target.value)} />
                      </label>
                    )}
                  </div>

                  <div className="editor-prop-actions">
                    <button
                      className="admin-button admin-button-primary"
                      type="button"
                      disabled={!dirty || busy === 'save'}
                      onClick={saveCurrentDraft}
                    >
                      {busy === 'save' ? 'Saving…' : 'Save draft'}
                    </button>
                    <button
                      className="admin-button admin-button-outline"
                      type="button"
                      disabled={!dirty || Boolean(busy)}
                      onClick={() => selectItem(selectedItem)}
                    >
                      Reset
                    </button>
                    <button
                      className="admin-button admin-button-ghost admin-danger-text"
                      type="button"
                      onClick={() => setConfirm({ kind: 'delete-content' })}
                      disabled={Boolean(busy)}
                    >
                      {selectedItem.type === 'image' ? 'Remove image' : 'Delete content'}
                    </button>
                  </div>
                  {selectedItem.hasUnpublishedChanges && (
                    <p className="admin-hint">This item has unpublished draft changes. Click Publish page to update the public site.</p>
                  )}
                </>
              )}
            </aside>
          </div>

          {selectedPage.slug !== 'home' && (
            <div className="admin-danger-zone">
              <div>
                <strong>Delete this page</strong>
                <p>Permanently removes the page and all its content from Neon.</p>
              </div>
              <button className="admin-button admin-button-outline admin-danger-text" type="button" onClick={() => setConfirm({ kind: 'delete-page' })}>
                Delete page
              </button>
            </div>
          )}
        </>
      )}

      {showNewPage && (
        <div className="admin-modal-backdrop" role="presentation" onClick={() => !busy && setShowNewPage(false)}>
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="new-page-title" onClick={(e) => e.stopPropagation()}>
            <span className="admin-kicker">New page</span>
            <h2 id="new-page-title">Create a draft page</h2>
            <form className="admin-form" onSubmit={createPage}>
              <label className="admin-field">
                <span>Page title</span>
                <input type="text" required maxLength={120} value={newPage.title} onChange={(e) => setNewPage({ ...newPage, title: e.target.value, slug: newPage.slug || slugify(e.target.value) })} placeholder="About us" />
              </label>
              <label className="admin-field">
                <span>URL slug</span>
                <input type="text" required maxLength={80} value={newPage.slug} onChange={(e) => setNewPage({ ...newPage, slug: slugify(e.target.value) })} placeholder="about-us" />
                <small>Published at /p/{newPage.slug || 'your-slug'}</small>
              </label>
              <label className="admin-field">
                <span>Page description (optional)</span>
                <textarea rows={3} value={newPage.description} onChange={(e) => setNewPage({ ...newPage, description: e.target.value })} />
              </label>
              <div className="admin-modal-actions">
                <button type="button" className="admin-button admin-button-outline" onClick={() => setShowNewPage(false)} disabled={Boolean(busy)}>Cancel</button>
                <button type="submit" className="admin-button admin-button-primary" disabled={busy === 'create-page'}>
                  {busy === 'create-page' ? 'Creating…' : 'Create draft page'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditPage && selectedPage && (
        <div className="admin-modal-backdrop" role="presentation" onClick={() => !busy && setShowEditPage(false)}>
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="edit-page-title" onClick={(e) => e.stopPropagation()}>
            <span className="admin-kicker">Page details</span>
            <h2 id="edit-page-title">Edit “{selectedPage.title}”</h2>
            <form className="admin-form" onSubmit={savePageDetails}>
              <label className="admin-field">
                <span>Page title</span>
                <input type="text" required maxLength={120} value={editPage.title} onChange={(e) => setEditPage({ ...editPage, title: e.target.value })} />
              </label>
              <label className="admin-field">
                <span>URL slug</span>
                <input type="text" required maxLength={80} value={editPage.slug} disabled={selectedPage.slug === 'home'} onChange={(e) => setEditPage({ ...editPage, slug: slugify(e.target.value) })} />
                {selectedPage.slug === 'home' && <small>The homepage slug is fixed.</small>}
              </label>
              <label className="admin-field">
                <span>Page description</span>
                <textarea rows={3} value={editPage.description} onChange={(e) => setEditPage({ ...editPage, description: e.target.value })} />
              </label>
              <div className="admin-modal-actions">
                <button type="button" className="admin-button admin-button-outline" onClick={() => setShowEditPage(false)} disabled={Boolean(busy)}>Cancel</button>
                <button type="submit" className="admin-button admin-button-primary" disabled={busy === 'edit-page'}>
                  {busy === 'edit-page' ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showNewContent && selectedPage && (
        <div className="admin-modal-backdrop" role="presentation" onClick={() => !busy && setShowNewContent(false)}>
          <div className="admin-modal" role="dialog" aria-modal="true" aria-labelledby="new-content-title" onClick={(e) => e.stopPropagation()}>
            <span className="admin-kicker">New content</span>
            <h2 id="new-content-title">Add content to “{selectedPage.title}”</h2>
            <form className="admin-form" onSubmit={createContent}>
              <div className="admin-field-row">
                <label className="admin-field">
                  <span>Content key</span>
                  <input type="text" required pattern="[a-z0-9]+([._-][a-z0-9]+)*" value={newContent.key} onChange={(e) => setNewContent({ ...newContent, key: e.target.value.toLowerCase() })} placeholder="about.heading" />
                </label>
                <label className="admin-field">
                  <span>Type</span>
                  <select value={newContent.type} onChange={(e) => setNewContent({ ...newContent, type: e.target.value, value: e.target.value === 'image' ? '' : newContent.value })}>
                    {CONTENT_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                </label>
              </div>
              <div className="admin-field-row">
                <label className="admin-field">
                  <span>Display label</span>
                  <input type="text" value={newContent.label} onChange={(e) => setNewContent({ ...newContent, label: e.target.value })} placeholder="About heading" />
                </label>
                <label className="admin-field">
                  <span>Section</span>
                  <input type="text" value={newContent.section} onChange={(e) => setNewContent({ ...newContent, section: e.target.value })} placeholder="About" />
                </label>
              </div>
              {newContent.type === 'image' ? (
                <label className="admin-field">
                  <span>Image URL (upload in Media library first)</span>
                  <input type="text" value={newContent.value} onChange={(e) => setNewContent({ ...newContent, value: e.target.value })} placeholder="/api/public/media/…" />
                </label>
              ) : newContent.type === 'json' ? (
                <label className="admin-field">
                  <span>JSON value</span>
                  <textarea rows={4} value={newContent.value} onChange={(e) => setNewContent({ ...newContent, value: e.target.value })} placeholder="{&quot;title&quot;: &quot;Hello&quot;}" />
                </label>
              ) : (
                <label className="admin-field">
                  <span>Value</span>
                  <textarea rows={3} value={newContent.value} required onChange={(e) => setNewContent({ ...newContent, value: e.target.value })} />
                </label>
              )}
              <div className="admin-modal-actions">
                <button type="button" className="admin-button admin-button-outline" onClick={() => setShowNewContent(false)} disabled={Boolean(busy)}>Cancel</button>
                <button type="submit" className="admin-button admin-button-primary" disabled={busy === 'create-content'}>
                  {busy === 'create-content' ? 'Adding…' : 'Add content'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        title={
          confirm?.kind === 'delete-content' ? `Remove “${contentLabel(selectedItem)}”?`
            : confirm?.kind === 'delete-page' ? `Delete “${selectedPage?.title}”?`
              : `Unpublish “${selectedPage?.title}”?`
        }
        message={
          confirm?.kind === 'delete-content'
            ? 'This deletes the content item from Neon. Published visitors will stop seeing it after publishing.'
            : confirm?.kind === 'delete-page'
              ? 'This permanently deletes the page and all of its content from Neon. This cannot be undone.'
              : 'Visitors will no longer be able to view this page. Draft content remains saved.'
        }
        confirmLabel={confirm?.kind === 'delete-page' ? 'Delete page' : confirm?.kind === 'delete-content' ? 'Remove content' : 'Unpublish page'}
        busy={busy === 'confirm'}
        onConfirm={() => {
          if (confirm?.kind === 'delete-content') deleteContent()
          else if (confirm?.kind === 'delete-page') deletePage()
          else unpublishPage()
        }}
        onCancel={() => setConfirm(null)}
      />
    </AdminFrame>
  )
}
