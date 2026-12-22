const configuredBase = typeof import.meta.env.VITE_API_BASE_URL === 'string'
  ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, '')
  : ''

// Public content is fetched from the same origin on Vercel (api/[...path].js).
// This module deliberately does not import authentication code.
export const PUBLIC_API_BASE = configuredBase || (import.meta.env.PROD ? '' : 'http://localhost:5000')

async function getJson(path, signal) {
  const response = await fetch(`${PUBLIC_API_BASE}/api/public${path}`, {
    cache: 'no-store',
    signal,
  })
  if (!response.ok) {
    throw new Error(`Public content request failed (${response.status}).`)
  }
  return response.json()
}

export function fetchPublicSite(signal) {
  return getJson('/site', signal)
}

export function fetchPublicPage(slug, signal) {
  return getJson(`/pages/${encodeURIComponent(slug)}`, signal)
}
