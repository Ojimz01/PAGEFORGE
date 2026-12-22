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

const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/1X8AAAAASUVORK5CYII='

async function main() {
  const jose = await import('jose')
  const { privateKey, publicKey } = await jose.generateKeyPair('EdDSA')
  const publicJwk = await jose.exportJWK(publicKey)
  publicJwk.kid = 'pageforge-cms-smoke'
  publicJwk.alg = 'EdDSA'
  publicJwk.use = 'sig'

  const jwksServer = http.createServer((req, res) => {
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ keys: [publicJwk] }))
  })
  await listen(jwksServer)

  const origin = `http://127.0.0.1:${jwksServer.address().port}`
  process.env.NEON_AUTH_BASE_URL = `${origin}/auth`
  process.env.NEON_AUTH_JWKS_URL = `${origin}/jwks`

  const createApp = require('../src/app')
  const appServer = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve) => appServer.once('listening', resolve))
  const base = `http://127.0.0.1:${appServer.address().port}`

  async function issueToken(email) {
    const now = Math.floor(Date.now() / 1000)
    return new jose.SignJWT({ email, emailVerified: true })
      .setProtectedHeader({ alg: 'EdDSA', kid: publicJwk.kid })
      .setIssuer(origin)
      .setAudience(origin)
      .setSubject('cms-smoke-user')
      .setIssuedAt(now)
      .setExpirationTime(now + 300)
      .sign(privateKey)
  }

  async function request(path, { method = 'GET', token, body, expectJson = true } = {}) {
    const headers = {}
    if (token) headers.authorization = `Bearer ${token}`
    if (body !== undefined) headers['content-type'] = 'application/json'
    const response = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return {
      status: response.status,
      body: expectJson ? await response.json().catch(() => null) : Buffer.from(await response.arrayBuffer()),
      contentType: response.headers.get('content-type'),
    }
  }

  function assert(condition, message) {
    if (!condition) throw new Error(message)
  }

  const ownerToken = await issueToken('ojimadaniel2013@gmail.com')
  const otherToken = await issueToken('someone.else@gmail.com')
  const suffix = Date.now().toString(36)
  const slug = `smoke-${suffix}`
  let createdPageId = null
  let createdContentIds = []
  let createdMediaId = null

  try {
    // 1. Unauthenticated and other-account write attempts must be rejected.
    const unauthorizedCalls = [
      ['GET', '/api/admin/state', undefined],
      ['POST', '/api/admin/pages', { websiteId: '00000000-0000-4000-8000-000000000000', title: 'Hack', slug }],
      ['POST', '/api/admin/content', { pageId: '00000000-0000-4000-8000-000000000000', key: 'x', value: 'x' }],
      ['PATCH', '/api/admin/content/00000000-0000-4000-8000-000000000000', { value: 'x' }],
      ['DELETE', '/api/admin/content/00000000-0000-4000-8000-000000000000', undefined],
      ['POST', '/api/admin/pages/00000000-0000-4000-8000-000000000000/publish', undefined],
      ['POST', '/api/admin/pages/00000000-0000-4000-8000-000000000000/unpublish', undefined],
      ['POST', '/api/admin/media', { data: TINY_PNG_BASE64, contentType: 'image/png' }],
      ['PATCH', '/api/admin/websites/00000000-0000-4000-8000-000000000000', { name: 'Hacked' }],
    ]
    for (const [method, path, body] of unauthorizedCalls) {
      const noAuth = await request(path, { method, body })
      assert([401, 403].includes(noAuth.status), `${method} ${path} without auth returned ${noAuth.status}`)
      const other = await request(path, { method, token: otherToken, body })
      assert([403, 404].includes(other.status), `${method} ${path} with other account returned ${other.status}`)
    }
    console.log('Unauthorized admin API checks: passed')

    // 2. Public site returns published starter content.
    const publicSite = await request('/api/public/site')
    assert(publicSite.status === 200, `Public site returned ${publicSite.status}`)
    assert(
      typeof publicSite.body.content['hero.title_accent'] === 'string',
      'Public site did not include published hero content',
    )
    console.log('Public published site: passed')

    // 3. Owner state (also seeds owner profile, website, homepage and starter content).
    const state = await request('/api/admin/state', { token: ownerToken })
    assert(state.status === 200, `Admin state returned ${state.status}: ${JSON.stringify(state.body)}`)
    assert(state.body.owner.email === 'ojimadaniel2013@gmail.com', 'Unexpected owner email in admin state')
    assert(state.body.websites.length >= 1, 'No website in admin state')
    const websiteId = state.body.websites[0].id
    console.log('Owner admin state: passed')

    // 4. Create draft page and content, confirm draft is not publicly visible.
    const createPage = await request('/api/admin/pages', {
      method: 'POST',
      token: ownerToken,
      body: { websiteId, title: `Smoke ${suffix}`, slug },
    })
    assert(createPage.status === 201, `Create page failed: ${createPage.status} ${JSON.stringify(createPage.body)}`)
    createdPageId = createPage.body.page.id
    assert(createPage.body.page.status === 'draft', 'New page should start as draft')

    const createContent = await request('/api/admin/content', {
      method: 'POST',
      token: ownerToken,
      body: { pageId: createdPageId, key: 'smoke.heading', type: 'text', value: 'First published value' },
    })
    assert(createContent.status === 201, `Create content failed: ${JSON.stringify(createContent.body)}`)
    createdContentIds.push(createContent.body.content.id)

    const draftPublic = await request(`/api/public/pages/${slug}`)
    assert(draftPublic.status === 404, `Draft page leaked publicly: ${draftPublic.status}`)
    console.log('Draft isolation on create: passed')

    // 5. Publish and verify public rendering.
    const publish = await request(`/api/admin/pages/${createdPageId}/publish`, { method: 'POST', token: ownerToken })
    assert(publish.status === 200, `Publish failed: ${publish.status}`)
    const published = await request(`/api/public/pages/${slug}`)
    assert(published.status === 200, `Published page missing: ${published.status}`)
    assert(published.body.content[0].value === 'First published value', 'Published value mismatch')
    console.log('Publish and public render: passed')

    // 6. Edit draft; public must still serve previous published value.
    const editContent = await request(`/api/admin/content/${createdContentIds[0]}`, {
      method: 'PATCH',
      token: ownerToken,
      body: { value: 'Second published value' },
    })
    assert(editContent.status === 200, `Content edit failed: ${JSON.stringify(editContent.body)}`)
    assert(editContent.body.content.hasUnpublishedChanges === true, 'Unpublished changes flag missing')
    const stillOld = await request(`/api/public/pages/${slug}`)
    assert(stillOld.body.content[0].value === 'First published value', 'Draft edit leaked to public before publish')
    console.log('Draft edit isolation: passed')

    // 7. Re-publish, then unpublish.
    await request(`/api/admin/pages/${createdPageId}/publish`, { method: 'POST', token: ownerToken })
    const republished = await request(`/api/public/pages/${slug}`)
    assert(republished.body.content[0].value === 'Second published value', 'Re-publish did not update public value')
    await request(`/api/admin/pages/${createdPageId}/unpublish`, { method: 'POST', token: ownerToken })
    const unpublished = await request(`/api/public/pages/${slug}`)
    assert(unpublished.status === 404, `Unpublished page still visible: ${unpublished.status}`)
    console.log('Re-publish and unpublish: passed')

    // 8. Image upload, public media proxy, and delete.
    const upload = await request('/api/admin/media', {
      method: 'POST',
      token: ownerToken,
      body: { data: TINY_PNG_BASE64, contentType: 'image/png', fileName: 'smoke.png', alt: 'Smoke pixel' },
    })
    assert(upload.status === 201, `Media upload failed: ${upload.status} ${JSON.stringify(upload.body)}`)
    createdMediaId = upload.body.media.id
    const mediaResponse = await request(upload.body.media.url, { expectJson: false })
    assert(mediaResponse.status === 200, `Public media proxy returned ${mediaResponse.status}`)
    assert(mediaResponse.contentType === 'image/png', `Unexpected media content type: ${mediaResponse.contentType}`)
    const badKey = await request('/api/public/media/not-a-real-key.png')
    assert(badKey.status === 404, 'Unknown media key was not rejected')
    console.log('Image upload and public media proxy: passed')

    // 9. Delete media, content and page.
    assert((await request(`/api/admin/media/${createdMediaId}`, { method: 'DELETE', token: ownerToken })).status === 200, 'Media delete failed')
    createdMediaId = null
    assert((await request(upload.body.media.url, { expectJson: false })).status === 404, 'Deleted media still accessible')
    assert((await request(`/api/admin/content/${createdContentIds[0]}`, { method: 'DELETE', token: ownerToken })).status === 200, 'Content delete failed')
    createdContentIds = []
    assert((await request(`/api/admin/pages/${createdPageId}`, { method: 'DELETE', token: ownerToken })).status === 200, 'Page delete failed')
    createdPageId = null
    console.log('Delete content, page and media: passed')

    // 10. Persistence check: reload state and confirm starter content remains.
    const finalState = await request('/api/admin/state', { token: ownerToken })
    assert(finalState.status === 200 && finalState.body.stats.contentItems >= 20, 'Starter content did not persist')
    console.log('Database persistence: passed')
  } finally {
    if (createdMediaId) {
      await request(`/api/admin/media/${createdMediaId}`, { method: 'DELETE', token: ownerToken }).catch(() => {})
    }
    if (createdPageId) {
      await request(`/api/admin/pages/${createdPageId}`, { method: 'DELETE', token: ownerToken }).catch(() => {})
    }
    await close(appServer)
    await close(jwksServer)
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
