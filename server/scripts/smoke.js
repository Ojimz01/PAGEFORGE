const http = require('http')
const createApp = require('../src/app')

const app = createApp()
const server = app.listen(0)

function request(path) {
  return new Promise((resolve, reject) => {
    const { port } = server.address()
    http
      .get({ host: '127.0.0.1', port, path }, (res) => {
        let body = ''
        res.on('data', (chunk) => {
          body += chunk
        })
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(body) })
          } catch (error) {
            reject(error)
          }
        })
      })
      .on('error', reject)
  })
}

server.on('listening', async () => {
  try {
    const root = await request('/')
    const health = await request('/api/health')

    const rootOk = root.status === 200 && root.body.message === 'PAGEFORGE API is running successfully!'
    const healthOk = health.body?.backend === 'running' && typeof health.body?.status === 'string'

    console.log(`Root endpoint: ${root.status}`)
    console.log(`Health endpoint: ${health.status} (${health.body.status})`)
    console.log(`Database status: ${health.body.database?.status}`)

    if (!rootOk || !healthOk) {
      throw new Error('API smoke check failed.')
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  } finally {
    server.close()
  }
})
