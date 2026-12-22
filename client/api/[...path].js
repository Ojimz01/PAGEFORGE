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

module.exports = createApp()
