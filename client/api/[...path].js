const path = require('path')
const Module = require('module')

// On Vercel, dependencies declared in client/package.json are installed in the
// function root (/var/task/node_modules). The shared server source resolves
// its requires from its own directory, so expose the function root via NODE_PATH.
if (process.env.VERCEL) {
  const functionNodeModules = path.join(__dirname, '..', 'node_modules')
  process.env.NODE_PATH = process.env.NODE_PATH
    ? `${functionNodeModules}${path.delimiter}${process.env.NODE_PATH}`
    : functionNodeModules
  Module._initPaths()
}

const createApp = require('./server-src/app')

const app = createApp()

// Vercel's generated /api catch-all route matches a single path segment, while
// vercel.json rewrites nested /api/:path* requests here with __pf_path set to
// the full sub-path. Restore the original Express path before dispatching.
module.exports = function handler(req, res) {
  const incoming = new URL(req.url || '/', 'http://localhost')
  const originalPath =
    (req.query && req.query.__pf_path) || incoming.searchParams.get('__pf_path')

  if (typeof originalPath === 'string' && originalPath.startsWith('/')) {
    const params = new URLSearchParams(incoming.searchParams)
    params.delete('__pf_path')
    const query = params.toString()
    req.url = `${originalPath}${query ? `?${query}` : ''}`
    req.query = Object.fromEntries(params)
  }
  return app(req, res)
}
