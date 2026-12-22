import { authClient } from './auth'

const configuredBase = typeof import.meta.env.VITE_API_BASE_URL === 'string'
  ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, '')
  : ''

// On Vercel the Express API is served from the same origin via api/[...path].js.
export const API_BASE = configuredBase || (import.meta.env.PROD ? '' : 'http://localhost:5000')

export function apiUrl(path) {
  const suffix = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE}/api${suffix}`
}

export async function getAdminToken() {
  if (!authClient) {
    throw new Error('Administrator authentication is not configured.')
  }

  let session
  try {
    session = await authClient.getSession()
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : 'Could not verify your administrator session.')
  }

  if (session?.error) {
    throw new Error(session.error.message || 'Could not verify your administrator session.')
  }

  const token = session?.data?.session?.token
  if (!token) {
    throw new Error('Your administrator session is missing an access token. Sign out and sign in again.')
  }

  return token
}

export async function apiRequest(path, { method = 'GET', body, signal } = {}) {
  const token = await getAdminToken()
  const headers = { Authorization: `Bearer ${token}` }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(apiUrl(path), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error?.name === 'AbortError') throw error
    throw new Error('Could not reach the PAGEFORGE API. Check your connection and try again.')
  }

  let data = null
  let jsonParsed = true
  try {
    data = await response.json()
  } catch {
    data = null
    jsonParsed = false
  }

  if (!response.ok) {
    const error = new Error(data?.error || `Request failed (${response.status}).`)
    error.status = response.status
    throw error
  }

  if (!jsonParsed) {
    const error = new Error('The server returned an unexpected response. Please try again.')
    error.status = response.status
    throw error
  }

  return data
}

export function isConfigError(error) {
  return error?.status === 503
}
