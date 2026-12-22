import { useCallback, useEffect, useState } from 'react'
import { apiRequest, isConfigError } from '../api'

const EMPTY_STATS = {
  websites: 0,
  pages: 0,
  publishedPages: 0,
  contentItems: 0,
  unpublishedChanges: 0,
  media: 0,
}

const EMPTY_STATE = {
  owner: null,
  websites: [],
  pages: [],
  content: [],
  media: [],
  stats: EMPTY_STATS,
}

function asArray(value) {
  return Array.isArray(value) ? value : []
}

function normalizeState(data) {
  const source = data && typeof data === 'object' && !Array.isArray(data) ? data : {}
  const stats = source.stats && typeof source.stats === 'object' && !Array.isArray(source.stats)
    ? source.stats
    : {}

  return {
    owner: source.owner && typeof source.owner === 'object' ? source.owner : null,
    websites: asArray(source.websites),
    pages: asArray(source.pages),
    content: asArray(source.content),
    media: asArray(source.media),
    stats: { ...EMPTY_STATS, ...stats },
  }
}

export function useAdminState() {
  const [state, setState] = useState(EMPTY_STATE)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [configError, setConfigError] = useState(false)
  const [version, setVersion] = useState(0)

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    setConfigError(false)

    apiRequest('/admin/state', { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return
        setState(normalizeState(data))
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
        const message = err instanceof Error ? err.message : 'CMS data could not be loaded.'
        console.error('PAGEFORGE admin state load failed:', { message, status: err?.status || null })
        setError(message)
        setConfigError(isConfigError(err))
        setState(EMPTY_STATE)
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [version])

  return { state, loading, error, configError, refresh }
}
