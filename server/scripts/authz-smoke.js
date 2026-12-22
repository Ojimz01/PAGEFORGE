const http = require('http')
const createApp = require('../src/app')

const app = createApp()
const server = app.listen(0)

function request(path, { method = 'GET', headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const { port } = server.address()
    const req = http.request(
      { host: '127.0.0.1', port, path, method, headers },
      (res) => {
        let body = ''
        res.on('data', (chunk) => {
          body += chunk
        })
        res.on('end', () => {
          let parsed
          try {
            parsed = JSON.parse(body)
          } catch {
            parsed = body
          }
          resolve({ status: res.statusCode, body: parsed, headers: res.headers })
        })
      },
    )
    req.on('error', reject)
    req.end()
  })
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

server.on('listening', async () => {
  try {
    const noAuth = await request('/api/admin/session')
    assert(noAuth.status === 401 || noAuth.status === 503, `Expected 401/503 for missing auth, got ${noAuth.status}`)
    assert(noAuth.headers['cache-control'] === 'no-store', 'Missing no-store on admin response')

    const badScheme = await request('/api/admin/session', { headers: { authorization: 'Basic abc' } })
    assert(badScheme.status === 401 || badScheme.status === 503, `Expected 401/503 for bad scheme, got ${badScheme.status}`)

    const badToken = await request('/api/admin/session', { headers: { authorization: 'Bearer not-a-real-jwt' } })
    assert([401, 403, 503].includes(badToken.status), `Expected 401/403/503 for bad token, got ${badToken.status}`)

    const unknownAdmin = await request('/api/admin/unknown', { headers: { authorization: 'Bearer not-a-real-jwt' } })
    assert([401, 403, 404, 503].includes(unknownAdmin.status), `Unexpected status for unknown admin route: ${unknownAdmin.status}`)
    assert(unknownAdmin.status !== 200, 'Unknown admin route must not return 200 without valid owner auth')

    console.log(JSON.stringify({
      noAuth: noAuth.status,
      badScheme: badScheme.status,
      badToken: badToken.status,
      unknownAdmin: unknownAdmin.status,
    }))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  } finally {
    server.close()
  }
})
