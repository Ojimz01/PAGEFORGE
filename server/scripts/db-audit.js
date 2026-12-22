const env = require('../src/config/env')
const { sql } = require('../src/db/client')

async function main() {
  if (!sql) {
    console.log('Database status: not_configured')
    return
  }

  const columns = await sql`
    SELECT table_schema, table_name, column_name, is_nullable, data_type
    FROM information_schema.columns
    WHERE (table_schema = 'public' AND table_name IN ('users', 'websites', 'pages', 'website_content', 'content_versions'))
       OR (table_schema = 'neon_auth' AND table_name IN ('user', 'session', 'account'))
    ORDER BY table_schema, table_name, ordinal_position
  `

  const counts = await sql`
    SELECT 'neon_auth.user' AS tbl, count(*)::text AS n FROM neon_auth.user
    UNION ALL SELECT 'neon_auth.session', count(*)::text FROM neon_auth.session
    UNION ALL SELECT 'neon_auth.account', count(*)::text FROM neon_auth.account
    UNION ALL SELECT 'public.users', count(*)::text FROM public.users
    UNION ALL SELECT 'public.websites', count(*)::text FROM public.websites
    UNION ALL SELECT 'public.pages', count(*)::text FROM public.pages
    UNION ALL SELECT 'public.website_content', count(*)::text FROM public.website_content
    UNION ALL SELECT 'public.content_versions', count(*)::text FROM public.content_versions
    ORDER BY 1
  `

  console.log('COLUMNS')
  for (const row of columns) {
    console.log(
      [row.table_schema, row.table_name, row.column_name, row.is_nullable, row.data_type].join(' | '),
    )
  }
  console.log('COUNTS')
  for (const row of counts) {
    console.log(`${row.tbl} = ${row.n}`)
  }
}

main().catch((error) => {
  console.error(`Database audit failed: ${error.message}`)
  process.exitCode = 1
})
