import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ContentItems, { humanizeKey } from '../cms/ContentItems'
import { CmsProvider, asText, useCms } from '../cms/CmsProvider'
import { fetchPublicPage } from '../cms/publicApi'
import '../App.css'
import '../cms.css'

function PageBody({ slug }) {
  const { text } = useCms()
  const [page, setPage] = useState(null)
  const [content, setContent] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    setNotFound(false)

    fetchPublicPage(slug, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        const payload = data && typeof data === 'object' ? data : {}
        setPage(payload.page && typeof payload.page === 'object' ? payload.page : null)
        setContent(Array.isArray(payload.content) ? payload.content : [])
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
        if (err?.message.includes('(404)')) {
          setNotFound(true)
        } else {
          setError(err instanceof Error ? err.message : 'This page could not be loaded.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })

    return () => controller.abort()
  }, [slug])

  const descriptionItem = content.find((item) => item.key === 'page.description')
  const description = descriptionItem ? asText(descriptionItem.value) : ''
  const mainItems = content.filter((item) => item.key !== 'page.description')

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="public-page-main">
        <div className="container public-page-head">
          <span className="eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            {text('website.label', 'Published page')}
          </span>
          {loading ? (
            <p className="section-lead" role="status">Loading published content…</p>
          ) : notFound ? (
            <>
              <h1 className="section-heading">This page is not published.</h1>
              <p className="section-lead">The page may have been unpublished or removed.</p>
              <Link className="btn btn-primary" to="/">Return to homepage</Link>
            </>
          ) : error ? (
            <>
              <h1 className="section-heading">Content is temporarily unavailable.</h1>
              <p className="section-lead">{error}</p>
              <Link className="btn btn-outline" to="/">Return to homepage</Link>
            </>
          ) : (
            <>
              <h1 className="section-heading">{page?.title || humanizeKey(slug)}</h1>
              {description && <p className="section-lead">{description}</p>}
            </>
          )}
        </div>
        {!loading && !error && !notFound && mainItems.length > 0 && (
          <ContentItems items={mainItems} />
        )}
      </main>
      <Footer />
    </div>
  )
}

export default function PublicPage() {
  const { slug } = useParams()
  return (
    <CmsProvider>
      <PageBody slug={slug} />
    </CmsProvider>
  )
}
