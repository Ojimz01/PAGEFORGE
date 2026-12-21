require('../src/config/env')
const { checkDatabaseHealth } = require('../src/db/health')

async function main() {
  const result = await checkDatabaseHealth()

  console.log(`Database status: ${result.status}`)
  if (result.message) {
    console.log(`Details: ${result.message}`)
  }

  if (result.status !== 'healthy') {
    process.exitCode = 1
  }
}

main().catch(() => {
  console.error('Database check failed unexpectedly.')
  process.exitCode = 1
})
