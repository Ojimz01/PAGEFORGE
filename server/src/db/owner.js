const env = require('../config/env')
const { sql } = require('./client')
const { ADMIN_EMAIL } = require('../middleware/requireAdmin')
const { HttpError } = require('../lib/validation')

const DEFAULT_SITE_URL = 'https://pageforge-kappa.vercel.app'

// Starter content mirrors the preserved landing page copy. It is inserted only
// when the homepage has no content rows yet, so existing records are never overwritten.
const STARTER_CONTENT = [
  {
    key: 'hero.eyebrow',
    type: 'text',
    value: 'Visual CMS · Built for administrators',
    metadata: { section: 'Hero', label: 'Eyebrow', order: 1 },
  },
  {
    key: 'hero.title_line_1',
    type: 'text',
    value: 'Your website.',
    metadata: { section: 'Hero', label: 'Heading line 1', order: 2 },
  },
  {
    key: 'hero.title_accent',
    type: 'text',
    value: 'Your content.',
    metadata: { section: 'Hero', label: 'Heading accent', order: 3 },
  },
  {
    key: 'hero.title_line_3',
    type: 'text',
    value: 'Your control.',
    metadata: { section: 'Hero', label: 'Heading line 3', order: 4 },
  },
  {
    key: 'hero.lead',
    type: 'text',
    value:
      'PAGEFORGE connects to the website you already have. Edit the words, images, prices and links your visitors see — visually, without opening a single source file.',
    metadata: { section: 'Hero', label: 'Description', order: 5 },
  },
  {
    key: 'hero.primary_cta_label',
    type: 'text',
    value: 'Try the demo',
    metadata: { section: 'Hero', label: 'Primary button label', order: 6 },
  },
  {
    key: 'hero.primary_cta_href',
    type: 'link',
    value: '#demo',
    metadata: { section: 'Hero', label: 'Primary button link', order: 7 },
  },
  {
    key: 'hero.secondary_cta_label',
    type: 'text',
    value: 'See how it works',
    metadata: { section: 'Hero', label: 'Secondary button label', order: 8 },
  },
  {
    key: 'hero.secondary_cta_href',
    type: 'link',
    value: '#how-it-works',
    metadata: { section: 'Hero', label: 'Secondary button link', order: 9 },
  },
  {
    key: 'hero.footnote',
    type: 'text',
    value: 'No code. No redeploy. Just the content, updated.',
    metadata: { section: 'Hero', label: 'Footnote', order: 10 },
  },
  {
    key: 'demo.special',
    type: 'text',
    value: 'Rice',
    metadata: { section: 'Demo', label: 'Demo special', order: 11 },
  },
  {
    key: 'features.heading_1',
    type: 'text',
    value: 'Built to manage content,',
    metadata: { section: 'Features', label: 'Heading line 1', order: 12 },
  },
  {
    key: 'features.heading_2',
    type: 'text',
    value: 'not rebuild websites.',
    metadata: { section: 'Features', label: 'Heading line 2', order: 13 },
  },
  {
    key: 'how.heading_highlight',
    type: 'text',
    value: 'Rice',
    metadata: { section: 'How it works', label: 'Highlighted word', order: 14 },
  },
  {
    key: 'how.lead',
    type: 'text',
    value: 'The same flow works for a single word or an entire page of content.',
    metadata: { section: 'How it works', label: 'Description', order: 15 },
  },
  {
    key: 'pricing.heading_2',
    type: 'text',
    value: 'Illustrative pricing.',
    metadata: { section: 'Pricing', label: 'Heading line 2', order: 16 },
  },
  {
    key: 'pricing.lead',
    type: 'text',
    value:
      'These plans communicate the intended direction of the product. No payment or checkout is connected in this preview.',
    metadata: { section: 'Pricing', label: 'Description', order: 17 },
  },
  {
    key: 'cta.heading',
    type: 'text',
    value: 'Give your content a place of its own.',
    metadata: { section: 'Final CTA', label: 'Heading', order: 18 },
  },
  {
    key: 'cta.lead',
    type: 'text',
    value:
      'PAGEFORGE is being shaped for teams who need to move quickly without waiting on code changes. Explore the direction, try the demonstration and see what visual content management can feel like.',
    metadata: { section: 'Final CTA', label: 'Description', order: 19 },
  },
  {
    key: 'cta.link_label',
    type: 'text',
    value: 'Get in touch',
    metadata: { section: 'Final CTA', label: 'Button label', order: 20 },
  },
  {
    key: 'cta.link_href',
    type: 'link',
    value: 'mailto:hello@pageforge.app',
    metadata: { section: 'Final CTA', label: 'Button link', order: 21 },
  },
  {
    key: 'footer.line',
    type: 'text',
    value: 'Visual content management for websites that already exist.',
    metadata: { section: 'Footer', label: 'Tagline', order: 22 },
  },
]

let cachedOwner = null
let cachedAt = 0
const CACHE_MS = 30_000

async function getAuthOwner() {
  const rows = await sql`
    SELECT id::text AS id, email, name, "emailVerified"
    FROM neon_auth.user
    WHERE lower(email) = ${ADMIN_EMAIL}
    LIMIT 1
  `
  const authUser = rows[0]
  if (!authUser || authUser.emailVerified !== true) {
    throw new HttpError(403, 'A verified administrator account is required.')
  }
  return authUser
}

async function ensureOwnerProfile(force = false) {
  if (!sql) {
    throw new HttpError(503, 'Database is not configured.')
  }

  if (!force && cachedOwner && Date.now() - cachedAt < CACHE_MS) {
    return cachedOwner
  }

  const authUser = await getAuthOwner()
  const fullName = authUser.name || 'PAGEFORGE Owner'

  const ownerRows = await sql`
    INSERT INTO public.users (id, full_name, email, password_hash, role, status)
    VALUES (${authUser.id}, ${fullName}, ${ADMIN_EMAIL}, NULL, 'admin', 'active')
    ON CONFLICT (id) DO UPDATE
      SET email = EXCLUDED.email,
          role = 'admin',
          status = 'active',
          full_name = CASE
            WHEN public.users.full_name IS NULL OR public.users.full_name = '' THEN EXCLUDED.full_name
            ELSE public.users.full_name
          END
    RETURNING id::text, full_name, email, role, status
  `
  const owner = ownerRows[0]

  const siteUrl = env.CLIENT_ORIGIN || DEFAULT_SITE_URL
  await sql`
    INSERT INTO public.websites (name, url, owner_id, description, status)
    VALUES ('PAGEFORGE', ${siteUrl}, ${owner.id}, 'PAGEFORGE public website', 'active')
    ON CONFLICT (owner_id, url) DO NOTHING
  `

  const websiteRows = await sql`
    SELECT id::text AS id, name, url, description, status
    FROM public.websites
    WHERE owner_id = ${owner.id} AND status = 'active'
    ORDER BY "created_at" ASC
    LIMIT 1
  `
  const website = websiteRows[0]
  if (!website) {
    throw new HttpError(500, 'Website record could not be initialized.')
  }

  await sql`
    INSERT INTO public.pages (website_id, title, slug, status)
    VALUES (${website.id}, 'Home', 'home', 'published')
    ON CONFLICT (website_id, slug) DO NOTHING
  `

  const pageRows = await sql`
    SELECT id::text AS id, title, slug, status
    FROM public.pages
    WHERE website_id = ${website.id} AND slug = 'home'
    LIMIT 1
  `
  const homePage = pageRows[0]

  const existingContent = await sql`
    SELECT count(*)::int AS count
    FROM public.website_content
    WHERE page_id = ${homePage.id}
  `

  if (existingContent[0].count === 0) {
    for (const item of STARTER_CONTENT) {
      await sql`
        INSERT INTO public.website_content (page_id, key, type, value, published_value, metadata)
        VALUES (
          ${homePage.id},
          ${item.key},
          ${item.type},
          ${JSON.stringify(item.value)}::jsonb,
          ${JSON.stringify(item.value)}::jsonb,
          ${JSON.stringify(item.metadata)}::jsonb
        )
        ON CONFLICT (page_id, key) DO NOTHING
      `
    }
  }

  const profile = { owner, website, homePage }
  cachedOwner = profile
  cachedAt = Date.now()
  return profile
}

module.exports = { ensureOwnerProfile, STARTER_CONTENT }
