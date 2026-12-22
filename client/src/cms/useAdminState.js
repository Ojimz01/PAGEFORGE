import { useCallback, useEffect, useState } from 'react'
import { apiRequest, isConfigError } from '../api'

const EMPTY_STATE = {
  owner: null,
  websites: [],
  pages: [],
  content: [],
  media: [],
  stats: {
    websites: 0,
    pages: 0,
    publishedPages: 0,
    contentItems: 0,
    unpublishedChanges: 0,
    media: 0,
  },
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
        setState({ ...EMPTY_STATE, ...data })
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
        setError(err instanceof Error ? err.message : 'CMS data could not be loaded.')
        setConfigError(isConfigError(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [version])

  return { state, loading, error, configError, refresh }
}
