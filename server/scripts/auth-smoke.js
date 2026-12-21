const http = require('http')

function listen(server) {
  return new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()))
  })
}

async function main() {
  const jose = await import('jose')
  const { privateKey, publicKey } = await jose.generateKeyPair('EdDSA')
  const publicJwk = await jose.exportJWK(publicKey)
  publicJwk.kid = 'pageforge-auth-smoke'
  publicJwk.alg = 'EdDSA'
  publicJwk.use = 'sig'

  const jwksServer = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ keys: [publicJwk] }))
  })
  await listen(jwksServer)

  const jwksUrl = `http://127.0.0.1:${jwksServer.address().port}/jwks`
  process.env.NEON_AUTH_BASE_URL = `http://127.0.0.1:${jwksServer.address().port}/auth`
  process.env.NEON_AUTH_JWKS_URL = jwksUrl

  const app = require('../src/app')
  const appServer = app().listen(0, '127.0.0.1')

  async function issueToken(claims, options = {}) {
    const now = Math.floor(Date.now() / 1000)
    return new jose.SignJWT(claims)
      .setProtectedHeader({ alg: 'EdDSA', kid: publicJwk.kid })
      .setIssuer(`http://127.0.0.1:${jwksServer.address().port}`)
      .setAudience(`http://127.0.0.1:${jwksServer.address().port}`)
      .setSubject('auth-smoke-user')
      .setIssuedAt(now)
      .setExpirationTime(options.expired ? now - 1 : now + 300)
      .sign(privateKey)
  }

  async function request(token) {
    const headers = token ? { authorization: `Bearer ${token}` } : {}
    const response = await fetch(
      `http://127.0.0.1:${appServer.address().port}/api/admin/session`,
      { headers },
    )
    return { status: response.status, body: await response.json() }
  }

  try {
    await new Promise((resolve) => appServer.once('listening', resolve))

    const cases = [
      { name: 'missing token', result: await request(), status: 401 },
      { name: 'malformed token', result: await request('not-a-jwt'), status: 401 },
      {
        name: 'other email',
        result: await request(await issueToken({ email: 'other@example.com', emailVerified: true })),
        status: 403,
      },
      {
        name: 'unverified admin email',
        result: await request(await issueToken({ email: 'ojimadaniel2013@gmail.com', emailVerified: false })),
        status: 403,
      },
      {
        name: 'authorized admin',
        result: await request(await issueToken({ email: 'ojimadaniel2013@gmail.com', emailVerified: true })),
        status: 200,
      },
      {
        name: 'expired admin token',
        result: await request(
          await issueToken(
            { email: 'ojimadaniel2013@gmail.com', emailVerified: true },
            { expired: true },
          ),
        ),
        status: 401,
      },
    ]

    for (const testCase of cases) {
      if (testCase.result.status !== testCase.status) {
        throw new Error(
          `${testCase.name}: expected ${testCase.status}, received ${testCase.result.status}.`,
        )
      }
      console.log(`${testCase.name}: ${testCase.result.status}`)
    }

    if (cases[4].result.body?.user?.email !== 'ojimadaniel2013@gmail.com') {
      throw new Error('Authorized session did not return the expected administrator.')
    }
  } finally {
    await close(appServer)
    await close(jwksServer)
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
