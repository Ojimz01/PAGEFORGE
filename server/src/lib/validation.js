const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const KEY_RE = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/

const CONTENT_TYPES = new Set([
  'text',
  'rich_text',
  'image',
  'video',
  'link',
  'button',
  'price',
  'number',
  'json',
])
const PAGE_STATUSES = new Set(['draft', 'published', 'archived'])
const WEBSITE_STATUSES = new Set(['active', 'archived'])

class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isUuid(value) {
  return typeof value === 'string' && UUID_RE.test(value)
}

function requireText(value, field, { min = 1, max = 500 } = {}) {
  if (typeof value !== 'string') {
    throw new HttpError(400, `${field} must be a string.`)
  }
  const trimmed = value.trim()
  if (trimmed.length < min || trimmed.length > max) {
    throw new HttpError(400, `${field} must be between ${min} and ${max} characters.`)
  }
  return trimmed
}

function optionalText(value, field, { max = 1000 } = {}) {
  if (value === undefined || value === null || value === '') return null
  return requireText(value, field, { min: 1, max })
}

function isSafeHref(value) {
  if (typeof value !== 'string') return false
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(value) && !/[\s<>]/.test(value)) return true
  return false
}

function requireUrl(value, field) {
  const text = requireText(value, field, { max: 2048 })
  try {
    const parsed = new URL(text)
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('Unsupported protocol')
    }
    return text
  } catch {
    throw new HttpError(400, `${field} must be a valid http(s) URL.`)
  }
}

function requireSlug(value, field = 'slug') {
  const text = requireText(value, field, { max: 80 }).toLowerCase()
  if (!SLUG_RE.test(text)) {
    throw new HttpError(400, `${field} may contain lowercase letters, numbers and hyphens only.`)
  }
  return text
}

function requireKey(value, field = 'key') {
  const text = requireText(value, field, { max: 80 }).toLowerCase()
  if (!KEY_RE.test(text)) {
    throw new HttpError(400, `${field} may contain lowercase letters, numbers, hyphens and underscores only.`)
  }
  return text
}

function requireEnum(value, allowed, field) {
  if (typeof value !== 'string' || !allowed.has(value)) {
    throw new HttpError(400, `${field} is not valid.`)
  }
  return value
}

function validateMetadata(value) {
  if (value === undefined || value === null) return {}
  if (!isObject(value)) {
    throw new HttpError(400, 'metadata must be an object.')
  }
  if (JSON.stringify(value).length > 4096) {
    throw new HttpError(400, 'metadata is too large.')
  }

  const result = {}
  if (value.visible !== undefined) {
    if (typeof value.visible !== 'boolean') {
      throw new HttpError(400, 'metadata.visible must be a boolean.')
    }
    result.visible = value.visible
  }
  if (value.order !== undefined) {
    if (!Number.isInteger(value.order) || value.order < 0 || value.order > 10000) {
      throw new HttpError(400, 'metadata.order must be a non-negative integer.')
    }
    result.order = value.order
  }
  if (value.section !== undefined) result.section = requireText(value.section, 'metadata.section', { max: 60 })
  if (value.label !== undefined) result.label = requireText(value.label, 'metadata.label', { max: 120 })
  if (value.alt !== undefined) result.alt = requireText(value.alt, 'metadata.alt', { max: 240 })
  if (value.href !== undefined) {
    if (!isSafeHref(value.href)) {
      throw new HttpError(400, 'metadata.href must be a safe http(s), mailto, relative or anchor URL.')
    }
    result.href = value.href
  }
  return result
}

function validateContentValue(type, value) {
  if (type === 'text' || type === 'rich_text') {
    return requireText(value, 'value', { min: 0, max: 5000 })
  }
  if (type === 'link' || type === 'button') {
    const text = requireText(value, 'value', { max: 2048 })
    if (!isSafeHref(text)) {
      throw new HttpError(400, 'value must be an http(s), relative or anchor URL.')
    }
    return text
  }
  if (type === 'price') {
    if (typeof value === 'number' && Number.isFinite(value)) return String(value)
    return requireText(value, 'value', { max: 40 })
  }
  if (type === 'number') {
    const num = typeof value === 'number' ? value : Number(value)
    if (!Number.isFinite(num)) {
      throw new HttpError(400, 'value must be a number.')
    }
    return num
  }
  if (type === 'image') {
    if (isObject(value)) {
      const url = requireText(value.url, 'value.url', { max: 2048 })
      if (!/^(\/api\/public\/media\/[a-zA-Z0-9._/-]+|https?:\/\/)/.test(url)) {
        throw new HttpError(400, 'Image URL is not valid.')
      }
      const result = { url }
      if (value.key !== undefined) result.key = requireText(value.key, 'value.key', { max: 240 })
      if (value.alt !== undefined) result.alt = requireText(value.alt, 'value.alt', { max: 240 })
      return result
    }
    const url = requireText(value, 'value', { max: 2048 })
    if (!/^(\/api\/public\/media\/[a-zA-Z0-9._/-]+|https?:\/\/)/.test(url)) {
      throw new HttpError(400, 'Image URL is not valid.')
    }
    return { url }
  }
  if (type === 'video') {
    const url = requireText(value, 'value', { max: 2048 })
    if (!/^https?:\/\//.test(url)) {
      throw new HttpError(400, 'Video URL must be an http(s) URL.')
    }
    return url
  }
  if (type === 'json') {
    if (!isObject(value) && !Array.isArray(value)) {
      throw new HttpError(400, 'value must be a JSON object or array.')
    }
    if (JSON.stringify(value).length > 50000) {
      throw new HttpError(400, 'value is too large.')
    }
    return value
  }
  throw new HttpError(400, 'Unsupported content type.')
}

module.exports = {
  CONTENT_TYPES,
  HttpError,
  PAGE_STATUSES,
  WEBSITE_STATUSES,
  isObject,
  isUuid,
  optionalText,
  requireEnum,
  requireKey,
  requireSlug,
  requireText,
  requireUrl,
  validateContentValue,
  validateMetadata,
}
