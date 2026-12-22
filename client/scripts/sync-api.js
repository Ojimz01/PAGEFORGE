import { cpSync, mkdirSync, rmSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Vercel deploys this project with `client` as the root directory. The shared
// Express API lives in `../server/src`, which is outside that root, so copy it
// into `client/api/server-src` at build time for reliable file tracing.
const clientDir = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const source = resolve(clientDir, '../server/src')
const target = resolve(clientDir, 'api/server-src')

rmSync(target, { recursive: true, force: true })
mkdirSync(dirname(target), { recursive: true })
cpSync(source, target, {
  recursive: true,
  filter: (entry) => !entry.split(/[\\/]/).includes('node_modules'),
})

console.log('Synced PAGEFORGE API source into client/api/server-src')
