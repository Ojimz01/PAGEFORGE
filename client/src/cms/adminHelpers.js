import { asImage, asText } from './CmsProvider'

export function humanizeKey(key) {
  return String(key || '')
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function contentLabel(item) {
  return item?.metadata?.label || humanizeKey(item?.key)
}

export function contentSummary(item) {
  if (!item) return ''
  const value = item.value
  if (item.type === 'image') {
    const image = asImage(value)
    return image ? image.url : 'No image selected'
  }
  if (typeof value === 'object' && value !== null) return JSON.stringify(value)
  return asText(value)
}

export function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function configHint(configError) {
  return configError
    ? ' The Vercel API environment variables may be missing (DATABASE_URL, NEON_AUTH_BASE_URL, NEON_AUTH_JWKS_URL).'
    : ''
}

export function getErrorMessage(error, fallback = 'The operation could not be completed.') {
  return error instanceof Error && error.message ? error.message : fallback
}
