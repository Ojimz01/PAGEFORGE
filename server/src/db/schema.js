const {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} = require('drizzle-orm/pg-core')

/**
 * PAGEFORGE CMS schema.
 *
 * Users are authenticated by Neon Managed Better Auth in the `neon_auth`
 * schema. This `public.users` table holds the owner's CMS authorization/profile
 * row and is linked by the same UUID (`neon_auth.user.id`). Content changes are
 * recorded in `content_versions` for history.
 */

const userRole = pgEnum('user_role', ['admin', 'user'])
const accountStatus = pgEnum('account_status', ['active', 'suspended'])
const websiteStatus = pgEnum('website_status', ['active', 'archived'])
const pageStatus = pgEnum('page_status', ['draft', 'published', 'archived'])
const contentType = pgEnum('content_type', [
  'text',
  'rich_text',
  'image',
  'video',
  'link',
  'button',
  'price',
  'number',
  'json',
])

const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    // Password hashes live in neon_auth.account for Managed Better Auth.
    passwordHash: text('password_hash'),
    role: userRole('role').notNull().default('user'),
    status: accountStatus('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    statusIdx: index('users_status_idx').on(table.status),
    roleIdx: index('users_role_idx').on(table.role),
  }),
)

const websites = pgTable(
  'websites',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    url: text('url').notNull(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    description: text('description'),
    status: websiteStatus('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    ownerUrlIdx: uniqueIndex('websites_owner_url_unique').on(table.ownerId, table.url),
    ownerIdx: index('websites_owner_idx').on(table.ownerId),
    statusIdx: index('websites_status_idx').on(table.status),
  }),
)

const pages = pgTable(
  'pages',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    websiteId: uuid('website_id')
      .notNull()
      .references(() => websites.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    slug: text('slug').notNull(),
    status: pageStatus('status').notNull().default('draft'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    websiteSlugIdx: uniqueIndex('pages_website_slug_unique').on(table.websiteId, table.slug),
    websiteStatusIdx: index('pages_website_status_idx').on(table.websiteId, table.status),
  }),
)

const websiteContent = pgTable(
  'website_content',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    pageId: uuid('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    // Stable identifier used by the editor and public renderer, e.g. "hero_heading".
    key: text('key').notNull(),
    type: contentType('type').notNull().default('text'),
    // JSONB keeps this flexible: strings, image objects, link objects, numbers, etc.
    // `value` is the current draft; `publishedValue` is what visitors see once the page is published.
    value: jsonb('value').notNull(),
    publishedValue: jsonb('published_value'),
    metadata: jsonb('metadata').notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    pageKeyIdx: uniqueIndex('website_content_page_key_unique').on(table.pageId, table.key),
    typeIdx: index('website_content_type_idx').on(table.type),
  }),
)

const contentVersions = pgTable(
  'content_versions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    contentId: uuid('content_id')
      .notNull()
      .references(() => websiteContent.id, { onDelete: 'cascade' }),
    previousValue: jsonb('previous_value'),
    newValue: jsonb('new_value').notNull(),
    updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    contentCreatedIdx: index('content_versions_content_created_idx').on(
      table.contentId,
      table.createdAt,
    ),
    updatedByIdx: index('content_versions_updated_by_idx').on(table.updatedBy),
  }),
)

const mediaAssets = pgTable(
  'media_assets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    objectKey: text('object_key').notNull().unique(),
    fileName: text('file_name').notNull(),
    contentType: text('content_type').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    alt: text('alt'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => ({
    ownerIdx: index('media_assets_owner_idx').on(table.ownerId),
  }),
)

module.exports = {
  accountStatus,
  contentVersions,
  contentType,
  mediaAssets,
  pageStatus,
  pages,
  userRole,
  users,
  websiteContent,
  websiteStatus,
  websites,
}
