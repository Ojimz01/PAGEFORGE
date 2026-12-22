const schema = require('../src/db/schema')

const expectedTables = {
  users: ['id', 'fullName', 'email', 'passwordHash', 'role', 'status', 'createdAt', 'updatedAt'],
  websites: ['id', 'name', 'url', 'ownerId', 'description', 'status', 'createdAt', 'updatedAt'],
  pages: ['id', 'websiteId', 'title', 'slug', 'status', 'publishedAt', 'createdAt', 'updatedAt'],
  websiteContent: [
    'id',
    'pageId',
    'key',
    'type',
    'value',
    'publishedValue',
    'metadata',
    'createdAt',
    'updatedAt',
  ],
  contentVersions: ['id', 'contentId', 'previousValue', 'newValue', 'updatedBy', 'createdAt'],
  mediaAssets: ['id', 'ownerId', 'objectKey', 'fileName', 'contentType', 'sizeBytes', 'alt', 'createdAt'],
}

function tableName(table) {
  const symbol = Object.getOwnPropertySymbols(table).find(
    (item) => item.description === 'drizzle:Name',
  )
  return symbol ? table[symbol] : null
}

const problems = []

for (const [exportName, columns] of Object.entries(expectedTables)) {
  const table = schema[exportName]

  if (!table) {
    problems.push(`Missing table export: ${exportName}`)
    continue
  }

  const name = tableName(table)
  if (!name) {
    problems.push(`Could not read table name for: ${exportName}`)
  }

  const missingColumns = columns.filter((column) => !(column in table))
  if (missingColumns.length > 0) {
    problems.push(`${exportName} missing columns: ${missingColumns.join(', ')}`)
  }
}

if (problems.length > 0) {
  throw new Error(`Schema validation failed:\n- ${problems.join('\n- ')}`)
}

const names = Object.keys(expectedTables)
  .map((exportName) => tableName(schema[exportName]))
  .join(', ')

console.log(`Schema validated: ${names}`)
