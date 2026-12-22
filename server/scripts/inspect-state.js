const { sql } = require('../src/db/client')

async function main() {
  console.log('websites', await sql`SELECT id::text, name, url, status FROM public.websites`)
  console.log('pages', await sql`SELECT id::text, title, slug, status FROM public.pages`)
  console.log(
    'content',
    await sql`SELECT key, type, value, published_value FROM public.website_content ORDER BY key LIMIT 5`,
  )
  console.log('content count', await sql`SELECT count(*)::int AS n FROM public.website_content`)
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
