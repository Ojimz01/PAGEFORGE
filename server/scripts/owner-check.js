const { sql } = require('../src/db/client')
const { ADMIN_EMAIL } = require('../src/middleware/requireAdmin')

async function main() {
  const rows = await sql`
    SELECT email, "emailVerified", name
    FROM neon_auth.user
    ORDER BY "createdAt"
  `
  for (const row of rows) {
    console.log(
      JSON.stringify({
        isOwner: String(row.email).trim().toLowerCase() === ADMIN_EMAIL,
        emailVerified: row.emailVerified === true,
        hasName: Boolean(row.name),
      }),
    )
  }
}

main().catch((error) => {
  console.error(`Owner check failed: ${error.message}`)
  process.exitCode = 1
})
