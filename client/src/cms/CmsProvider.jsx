import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { fetchPublicSite } from './publicApi'

export const KNOWN_CONTENT_KEYS = new Set([
  'hero.eyebrow',
  'hero.title_line_1',
  'hero.title_accent',
  'hero.title_line_3',
  'hero.lead',
  'hero.primary_cta_label',
  'hero.primary_cta_href',
  'hero.secondary_cta_label',
  'hero.secondary_cta_href',
  'hero.footnote',
  'demo.special',
  'features.heading_1',
  'features.heading_2',
  'how.heading_highlight',
  'how.lead',
  'pricing.heading_2',
  'pricing.lead',
  'cta.heading',
  'cta.lead',
  'cta.link_label',
  'cta.link_href',
  'footer.line',
  'nav.features_label',
  'nav.how_label',
  'nav.pricing_label',
  'nav.sign_in_label',
  'nav.get_started_label',
  'page.description',
])

const CmsContext = createContext({
  content: {},
  website: null,
  pages: [],
  loading: false,
  error: null,
  refresh: async () => {},
})

export function isSafeHref(value) {
  if (typeof value !== 'string') return false
  return /^(https?:\/\/|mailto:|\/|#)/i.test(value) && !/[\s<>]/.test(value)
}

export function asText(value) {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  return ''
}

export function asImage(value) {
  if (value && typeof value === 'object' && typeof value.url === 'string' && value.url) {
    return { url: value.url, alt: typeof value.alt === 'string' ? value.alt : '' }
  }
  if (typeof value === 'string' && /^(\/api\/public\/media\/|https?:\/\/)/.test(value)) {
    return { url: value, alt: '' }
  }
  return null
}

export function useCms() {
  const context = useContext(CmsContext)
  const content = context.content || {}

  return {
    ...context,
    text: (key, fallback = '') => {
      const value = asText(content[key])
      return value.trim() ? value : fallback
    },
    link: (key, fallback = '#') => {
      const value = asText(content[key])
      return isSafeHref(value) ? value : fallback
    },
    image: (key) => asImage(content[key]),
    extraContent: Object.entries(content).filter(
      ([key]) => !KNOWN_CONTENT_KEYS.has(key) && !key.startsWith('page.'),
    ),
  }
}

export function CmsProvider({ children, overrideContent, overrideTitle }) {
  const [site, setSite] = useState({ website: null, pages: [], content: {} })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    fetchPublicSite(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setSite({
          website: data.website || null,
          pages: Array.isArray(data.pages) ? data.pages : [],
          content: data.content && typeof data.content === 'object' ? data.content : {},
        })
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
        // Public pages stay usable with preserved static copy when the API is unavailable.
        setError(err instanceof Error ? err.message : 'Published content could not be loaded.')
        setSite({ website: null, pages: [], content: {} })
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [version])

  const value = useMemo(() => {
    const mergedContent = overrideContent
      ? { ...site.content, ...overrideContent }
      : site.content
    return {
      website: overrideTitle ? site.website : site.website,
      pages: site.pages,
      content: mergedContent,
      pageTitle: overrideTitle || null,
      loading,
      error,
      refresh: () => setVersion((v) => v + 1),
    }
  }, [site, overrideContent, overrideTitle, loading, error])

  return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>
}
