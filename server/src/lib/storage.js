const crypto = require('crypto')
const env = require('../config/env')
const { HttpError } = require('./validation')

let s3 = null

function getSdk() {
  if (!s3) s3 = require('@aws-sdk/client-s3')
  return s3
}

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
  ['image/avif', 'avif'],
])
const OBJECT_KEY_RE = /^[0-9a-f-]{36}\.(png|jpg|webp|gif|avif)$/i

let client = null

function getClient() {
  if (!env.isStorageConfigured) {
    throw new HttpError(503, 'Image storage is not configured.')
  }
  if (!client) {
    const { S3Client } = getSdk()
    client = new S3Client({
      endpoint: env.AWS_ENDPOINT_URL_S3,
      region: env.AWS_REGION,
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      },
      forcePathStyle: true,
    })
  }
  return client
}

function assertStorageConfigured() {
  getClient()
}

function isValidObjectKey(key) {
  return typeof key === 'string' && OBJECT_KEY_RE.test(key)
}

function hasValidImageSignature(buffer, contentType) {
  if (contentType === 'image/png') {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  }
  if (contentType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  }
  if (contentType === 'image/gif') {
    return buffer.length >= 6 && ['GIF87a', 'GIF89a'].includes(buffer.subarray(0, 6).toString('ascii'))
  }
  if (contentType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    )
  }
  if (contentType === 'image/avif') {
    return buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp'
  }
  return false
}

function decodeImageUpload({ data, contentType, fileName }) {
  if (typeof data !== 'string' || !data.trim()) {
    throw new HttpError(400, 'Image data is required.')
  }

  let normalized = data.trim()
  let declaredType = typeof contentType === 'string' ? contentType.trim().toLowerCase() : null
  const dataUrlMatch = normalized.match(/^data:([^;,]+);base64,(.+)$/i)
  if (dataUrlMatch) {
    declaredType = declaredType || dataUrlMatch[1].toLowerCase()
    normalized = dataUrlMatch[2]
  }

  if (!declaredType || !ALLOWED_TYPES.has(declaredType)) {
    throw new HttpError(400, 'Only PNG, JPEG, WebP, GIF and AVIF images are allowed.')
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalized) || normalized.length % 4 !== 0) {
    throw new HttpError(400, 'Image data must be valid base64.')
  }

  const buffer = Buffer.from(normalized, 'base64')
  if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
    throw new HttpError(400, `Image must be smaller than ${Math.round(MAX_UPLOAD_BYTES / 1024 / 1024)} MB.`)
  }

  if (!hasValidImageSignature(buffer, declaredType)) {
    throw new HttpError(400, 'Image file content does not match the declared type.')
  }

  const cleanName =
    typeof fileName === 'string' && fileName.trim()
      ? fileName.trim().replace(/[^\w.\- ]/g, '').slice(0, 120)
      : `image.${ALLOWED_TYPES.get(declaredType)}`

  return {
    buffer,
    contentType: declaredType,
    fileName: cleanName || `image.${ALLOWED_TYPES.get(declaredType)}`,
    extension: ALLOWED_TYPES.get(declaredType),
  }
}

function createObjectKey(extension) {
  return `${crypto.randomUUID()}.${extension}`
}

async function putImage(objectKey, buffer, contentType) {
  const { PutObjectCommand } = getSdk()
  await getClient().send(
    new PutObjectCommand({
      Bucket: env.STORAGE_BUCKET,
      Key: objectKey,
      Body: buffer,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    }),
  )
}

async function getImage(objectKey) {
  const { GetObjectCommand } = getSdk()
  const response = await getClient().send(
    new GetObjectCommand({
      Bucket: env.STORAGE_BUCKET,
      Key: objectKey,
    }),
  )
  return response
}

async function deleteImage(objectKey) {
  const { DeleteObjectCommand } = getSdk()
  await getClient().send(
    new DeleteObjectCommand({
      Bucket: env.STORAGE_BUCKET,
      Key: objectKey,
    }),
  )
}

module.exports = {
  MAX_UPLOAD_BYTES,
  assertStorageConfigured,
  createObjectKey,
  decodeImageUpload,
  deleteImage,
  getImage,
  isValidObjectKey,
  putImage,
}
