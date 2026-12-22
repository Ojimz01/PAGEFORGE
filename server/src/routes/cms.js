const { Router } = require('express')
const env = require('../config/env')
const { sql } = require('../db/client')
const { ensureOwnerProfile } = require('../db/owner')
const {
  HttpError,
  CONTENT_TYPES,
  isUuid,
  optionalText,
  requireEnum,
  requireKey,
  requireSlug,
  requireText,
  requireUrl,
  validateContentValue,
  validateMetadata,
} = require('../lib/validation')
const storage = require('../lib/storage')

const publicRouter = Router()
const adminRouter = Router()

function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)
}

function ensureDatabase() {
  if (!sql) throw new HttpError(503, 'Database is not configured.')
}

function serializeContent(row) {
  return {
    id: row.id,
    pageId: row.page_id,
    key: row.key,
    type: row.type,
    value: row.value,
    publishedValue: row.published_value,
    hasUnpublishedChanges:
      row.published_value === null || JSON.stringify(row.value) !== JSON.stringify(row.published_value),
    metadata: row.metadata || {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function serializePage(row) {
  return {
    id: row.id,
    websiteId: row.website_id,
    title: row.title,
    slug: row.slug,
    status: row.status,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function serializeWebsite(row) {
  return {
    id: row.id,
    name: row.name,
    url: row.url,
    ownerId: row.owner_id,
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function serializeMedia(row) {
  return {
    id: row.id,
    objectKey: row.object_key,
    fileName: row.file_name,
    contentType: row.content_type,
    sizeBytes: row.size_bytes,
    alt: row.alt,
    url: `/api/public/media/${encodeURIComponent(row.object_key)}`,
    createdAt: row.created_at,
  }
}

function contentMap(rows) {
  const map = {}
  for (const row of rows) {
    map[row.key] = row.published_value === null ? row.value : row.published_value
  }
  return map
}

async function getOwnedWebsite(websiteId, ownerId) {
  if (!isUuid(websiteId)) throw new HttpError(400, 'Invalid website ID.')
  const rows = await sql`
    SELECT * FROM public.websites
    WHERE id = ${websiteId} AND owner_id = ${ownerId}
    LIMIT 1
  `
  if (!rows[0]) throw new HttpError(404, 'Website not found.')
  return rows[0]
}

async function getOwnedPage(pageId, ownerId) {
  if (!isUuid(pageId)) throw new HttpError(400, 'Invalid page ID.')
  const rows = await sql`
    SELECT p.* FROM public.pages p
    JOIN public.websites w ON w.id = p.website_id
    WHERE p.id = ${pageId} AND w.owner_id = ${ownerId}
    LIMIT 1
  `
  if (!rows[0]) throw new HttpError(404, 'Page not found.')
  return rows[0]
}

async function getOwnedContent(contentId, ownerId) {
  if (!isUuid(contentId)) throw new HttpError(400, 'Invalid content ID.')
  const rows = await sql`
    SELECT c.* FROM public.website_content c
    JOIN public.pages p ON p.id = c.page_id
    JOIN public.websites w ON w.id = p.website_id
    WHERE c.id = ${contentId} AND w.owner_id = ${ownerId}
    LIMIT 1
  `
  if (!rows[0]) throw new HttpError(404, 'Content item not found.')
  return rows[0]
}

async function getOwnedMedia(mediaId, ownerId) {
  if (!isUuid(mediaId)) throw new HttpError(400, 'Invalid media ID.')
  const rows = await sql`
    SELECT * FROM public.media_assets
    WHERE id = ${mediaId} AND owner_id = ${ownerId}
    LIMIT 1
  `
  if (!rows[0]) throw new HttpError(404, 'Media asset not found.')
  return rows[0]
}

// ---------------------------------------------------------------------------
// Public, read-only API (published content and media only)
// ---------------------------------------------------------------------------

publicRouter.get(
  '/site',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    // Ensure the owner profile and starter content exist on a fresh database.
    // This is idempotent and never overwrites existing content.
    try {
      await ensureOwnerProfile()
    } catch (error) {
      if (!(error instanceof HttpError && error.status === 403)) throw error
    }

    const websites = await sql`
      SELECT * FROM public.websites
      WHERE status = 'active'
      ORDER BY "created_at" ASC
      LIMIT 1
    `
    const website = websites[0]
    if (!website) {
      return res.status(404).json({ error: 'No published website found.' })
    }

    const pages = await sql`
      SELECT * FROM public.pages
      WHERE website_id = ${website.id} AND status = 'published'
      ORDER BY (slug = 'home') DESC, "created_at" ASC
    `
    const homePage = pages.find((page) => page.slug === 'home') || pages[0]
    let contentRows = []
    if (homePage) {
      contentRows = await sql`
        SELECT key, published_value
        FROM public.website_content
        WHERE page_id = ${homePage.id} AND published_value IS NOT NULL
        ORDER BY NULLIF(metadata->>'order', '')::int ASC NULLS LAST, key ASC
      `
    }

    res.set('Cache-Control', 'no-store')
    return res.json({
      website: { id: website.id, name: website.name, url: website.url, description: website.description },
      pages: pages.map((page) => ({ id: page.id, title: page.title, slug: page.slug, publishedAt: page.published_at })),
      content: contentMap(contentRows),
    })
  }),
)

publicRouter.get(
  '/pages/:slug',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const slug = requireSlug(req.params.slug, 'slug')
    const pages = await sql`
      SELECT p.* FROM public.pages p
      JOIN public.websites w ON w.id = p.website_id
      WHERE p.slug = ${slug} AND p.status = 'published' AND w.status = 'active'
      LIMIT 1
    `
    const page = pages[0]
    if (!page) return res.status(404).json({ error: 'Page not found.' })

    const rows = await sql`
      SELECT key, type, published_value, metadata
      FROM public.website_content
      WHERE page_id = ${page.id} AND published_value IS NOT NULL
      ORDER BY NULLIF(metadata->>'order', '')::int ASC NULLS LAST, key ASC
    `
    res.set('Cache-Control', 'no-store')
    return res.json({
      page: { id: page.id, title: page.title, slug: page.slug, publishedAt: page.published_at },
      content: rows.map((row) => ({
        key: row.key,
        type: row.type,
        value: row.published_value,
        metadata: row.metadata || {},
      })),
    })
  }),
)

publicRouter.get(
  '/media/:key',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const key = req.params.key
    if (!storage.isValidObjectKey(key)) {
      return res.status(404).json({ error: 'Media not found.' })
    }

    const rows = await sql`
      SELECT object_key, content_type FROM public.media_assets
      WHERE object_key = ${key}
      LIMIT 1
    `
    if (!rows[0]) return res.status(404).json({ error: 'Media not found.' })

    storage.assertStorageConfigured()
    const object = await storage.getImage(key)
    if (!object.Body) return res.status(404).json({ error: 'Media not found.' })

    res.set('Content-Type', rows[0].content_type)
    res.set('Cache-Control', 'public, max-age=31536000, immutable')
    res.set('X-Content-Type-Options', 'nosniff')
    res.set('Content-Disposition', 'inline')

    const body = object.Body
    if (typeof body.transformToByteArray === 'function') {
      const bytes = await body.transformToByteArray()
      return res.send(Buffer.from(bytes))
    }
    if (typeof body.transformToString === 'function') {
      return res.send(await body.transformToString())
    }
    return res.send(body)
  }),
)

// ---------------------------------------------------------------------------
// Admin API — every route is behind requireAdmin and owner-scoped in the DB.
// ---------------------------------------------------------------------------

adminRouter.get(
  '/state',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()

    const [websites, pages, content, media] = await Promise.all([
      sql`SELECT * FROM public.websites WHERE owner_id = ${owner.id} ORDER BY "created_at" ASC`,
      sql`
        SELECT p.* FROM public.pages p
        JOIN public.websites w ON w.id = p.website_id
        WHERE w.owner_id = ${owner.id}
        ORDER BY (p.slug = 'home') DESC, p."created_at" ASC
      `,
      sql`
        SELECT c.* FROM public.website_content c
        JOIN public.pages p ON p.id = c.page_id
        JOIN public.websites w ON w.id = p.website_id
        WHERE w.owner_id = ${owner.id}
        ORDER BY c.metadata->>'order' ASC NULLS LAST, c.key ASC
      `,
      sql`SELECT * FROM public.media_assets WHERE owner_id = ${owner.id} ORDER BY "created_at" DESC`,
    ])

    res.set('Cache-Control', 'no-store')
    return res.json({
      owner: { id: owner.id, email: owner.email, fullName: owner.full_name, role: owner.role },
      websites: websites.map(serializeWebsite),
      pages: pages.map(serializePage),
      content: content.map(serializeContent),
      media: media.map(serializeMedia),
      stats: {
        websites: websites.length,
        pages: pages.length,
        publishedPages: pages.filter((p) => p.status === 'published').length,
        contentItems: content.length,
        unpublishedChanges: content.filter(
          (c) => c.published_value === null || JSON.stringify(c.value) !== JSON.stringify(c.published_value),
        ).length,
        media: media.length,
      },
    })
  }),
)

adminRouter.post(
  '/websites',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const name = requireText(req.body?.name, 'name', { max: 120 })
    const url = requireUrl(req.body?.url, 'url')
    const description = optionalText(req.body?.description, 'description', { max: 500 })

    const rows = await sql`
      INSERT INTO public.websites (name, url, owner_id, description, status)
      VALUES (${name}, ${url}, ${owner.id}, ${description}, 'active')
      ON CONFLICT (owner_id, url) DO NOTHING
      RETURNING *
    `
    if (!rows[0]) {
      throw new HttpError(409, 'A website with this URL already exists.')
    }
    return res.status(201).json({ website: serializeWebsite(rows[0]) })
  }),
)

adminRouter.patch(
  '/websites/:id',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const current = await getOwnedWebsite(req.params.id, owner.id)

    const name = req.body?.name === undefined ? current.name : requireText(req.body.name, 'name', { max: 120 })
    const url = req.body?.url === undefined ? current.url : requireUrl(req.body.url, 'url')
    const description =
      req.body?.description === undefined
        ? current.description
        : optionalText(req.body.description, 'description', { max: 500 })
    const status =
      req.body?.status === undefined
        ? current.status
        : requireEnum(req.body.status, new Set(['active', 'archived']), 'status')

    const rows = await sql`
      UPDATE public.websites
      SET name = ${name}, url = ${url}, description = ${description}, status = ${status}
      WHERE id = ${current.id} AND owner_id = ${owner.id}
      RETURNING *
    `
    return res.json({ website: serializeWebsite(rows[0]) })
  }),
)

adminRouter.delete(
  '/websites/:id',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const current = await getOwnedWebsite(req.params.id, owner.id)

    const countRows = await sql`SELECT count(*)::int AS count FROM public.websites WHERE owner_id = ${owner.id}`
    if (countRows[0].count <= 1) {
      throw new HttpError(400, 'At least one website must remain.')
    }

    await sql`DELETE FROM public.websites WHERE id = ${current.id} AND owner_id = ${owner.id}`
    return res.json({ ok: true })
  }),
)

adminRouter.post(
  '/pages',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    if (!isUuid(req.body?.websiteId)) throw new HttpError(400, 'Invalid website ID.')
    await getOwnedWebsite(req.body.websiteId, owner.id)

    const title = requireText(req.body?.title, 'title', { max: 120 })
    const slug = requireSlug(req.body?.slug ?? title, 'slug')

    const rows = await sql`
      INSERT INTO public.pages (website_id, title, slug, status)
      VALUES (${req.body.websiteId}, ${title}, ${slug}, 'draft')
      ON CONFLICT (website_id, slug) DO NOTHING
      RETURNING *
    `
    if (!rows[0]) {
      throw new HttpError(409, 'A page with this slug already exists on this website.')
    }
    return res.status(201).json({ page: serializePage(rows[0]) })
  }),
)

adminRouter.patch(
  '/pages/:id',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const current = await getOwnedPage(req.params.id, owner.id)

    const title = req.body?.title === undefined ? current.title : requireText(req.body.title, 'title', { max: 120 })
    const slug =
      req.body?.slug === undefined
        ? current.slug
        : current.slug === 'home'
          ? current.slug
          : requireSlug(req.body.slug, 'slug')

    const rows = await sql`
      UPDATE public.pages
      SET title = ${title}, slug = ${slug}
      WHERE id = ${current.id}
      RETURNING *
    `
    return res.json({ page: serializePage(rows[0]) })
  }),
)

adminRouter.delete(
  '/pages/:id',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const current = await getOwnedPage(req.params.id, owner.id)
    if (current.slug === 'home') {
      throw new HttpError(400, 'The homepage cannot be deleted.')
    }

    await sql`DELETE FROM public.pages WHERE id = ${current.id}`
    return res.json({ ok: true })
  }),
)

adminRouter.post(
  '/pages/:id/publish',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const current = await getOwnedPage(req.params.id, owner.id)

    await sql`
      UPDATE public.website_content
      SET published_value = value
      WHERE page_id = ${current.id}
    `
    const rows = await sql`
      UPDATE public.pages
      SET status = 'published', published_at = now()
      WHERE id = ${current.id}
      RETURNING *
    `
    return res.json({ page: serializePage(rows[0]) })
  }),
)

adminRouter.post(
  '/pages/:id/unpublish',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const current = await getOwnedPage(req.params.id, owner.id)

    const rows = await sql`
      UPDATE public.pages
      SET status = 'draft', published_at = NULL
      WHERE id = ${current.id}
      RETURNING *
    `
    return res.json({ page: serializePage(rows[0]) })
  }),
)

adminRouter.post(
  '/content',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    await getOwnedPage(req.body?.pageId, owner.id)

    const key = requireKey(req.body?.key, 'key')
    const type = requireEnum(req.body?.type ?? 'text', CONTENT_TYPES, 'type')
    const value = validateContentValue(type, req.body?.value)
    const metadata = validateMetadata(req.body?.metadata)

    const rows = await sql`
      INSERT INTO public.website_content (page_id, key, type, value, metadata)
      VALUES (${req.body.pageId}, ${key}, ${type}, ${JSON.stringify(value)}::jsonb, ${JSON.stringify(metadata)}::jsonb)
      ON CONFLICT (page_id, key) DO NOTHING
      RETURNING *
    `
    if (!rows[0]) {
      throw new HttpError(409, 'A content item with this key already exists on this page.')
    }

    await sql`
      INSERT INTO public.content_versions (content_id, new_value, updated_by)
      VALUES (${rows[0].id}, ${JSON.stringify(value)}::jsonb, ${owner.id})
    `
    return res.status(201).json({ content: serializeContent(rows[0]) })
  }),
)

adminRouter.patch(
  '/content/:id',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const current = await getOwnedContent(req.params.id, owner.id)

    const type = req.body?.type === undefined ? current.type : requireEnum(req.body.type, CONTENT_TYPES, 'type')
    const value = req.body?.value === undefined ? current.value : validateContentValue(type, req.body.value)
    const metadata = req.body?.metadata === undefined ? current.metadata : validateMetadata(req.body.metadata)

    const rows = await sql`
      UPDATE public.website_content
      SET type = ${type}, value = ${JSON.stringify(value)}::jsonb, metadata = ${JSON.stringify(metadata)}::jsonb
      WHERE id = ${current.id}
      RETURNING *
    `
    await sql`
      INSERT INTO public.content_versions (content_id, previous_value, new_value, updated_by)
      VALUES (${current.id}, ${JSON.stringify(current.value)}::jsonb, ${JSON.stringify(value)}::jsonb, ${owner.id})
    `
    return res.json({ content: serializeContent(rows[0]) })
  }),
)

adminRouter.delete(
  '/content/:id',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const current = await getOwnedContent(req.params.id, owner.id)
    await sql`DELETE FROM public.website_content WHERE id = ${current.id}`
    return res.json({ ok: true })
  }),
)

adminRouter.post(
  '/media',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    storage.assertStorageConfigured()

    const image = storage.decodeImageUpload(req.body || {})
    const alt = optionalText(req.body?.alt, 'alt', { max: 240 })
    const objectKey = storage.createObjectKey(image.extension)

    await storage.putImage(objectKey, image.buffer, image.contentType)
    const rows = await sql`
      INSERT INTO public.media_assets (owner_id, object_key, file_name, content_type, size_bytes, alt)
      VALUES (${owner.id}, ${objectKey}, ${image.fileName}, ${image.contentType}, ${image.buffer.length}, ${alt})
      RETURNING *
    `
    return res.status(201).json({ media: serializeMedia(rows[0]) })
  }),
)

adminRouter.delete(
  '/media/:id',
  asyncRoute(async (req, res) => {
    ensureDatabase()
    const { owner } = await ensureOwnerProfile()
    const asset = await getOwnedMedia(req.params.id, owner.id)
    storage.assertStorageConfigured()

    await storage.deleteImage(asset.object_key)
    await sql`DELETE FROM public.media_assets WHERE id = ${asset.id} AND owner_id = ${owner.id}`
    return res.json({ ok: true })
  }),
)

module.exports = { publicRouter, adminRouter }
