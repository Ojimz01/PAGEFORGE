import { asImage, asText, isSafeHref } from './CmsProvider'

export function humanizeKey(key) {
  return key
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function renderContentValue(item) {
  const value = item.value
  const label = item.metadata?.label || humanizeKey(item.key)

  if (item.type === 'image') {
    const image = asImage(value)
    if (!image) return null
    return (
      <img
        className="cms-content-image"
        src={image.url}
        alt={image.alt || label}
        loading="lazy"
      />
    )
  }

  if (item.type === 'video' && typeof value === 'string' && /^https?:\/\//.test(value)) {
    return (
      <a className="cms-content-link" href={value} target="_blank" rel="noreferrer noopener">
        Watch {label.toLowerCase()}
      </a>
    )
  }

  if (item.type === 'link' || item.type === 'button') {
    const href = asText(value)
    if (isSafeHref(href)) {
      return (
        <a className="cms-content-link" href={href}>
          {label}
        </a>
      )
    }
    return null
  }

  if (item.type === 'json') {
    return <pre className="cms-content-pre">{JSON.stringify(value, null, 2)}</pre>
  }

  const text = asText(value)
  if (!text.trim()) return null
  return <p className="cms-content-text">{text}</p>
}

export default function ContentItems({ items, title }) {
  const visible = (items || []).filter((item) => item.metadata?.visible !== false)
  if (!visible.length) return null

  const groups = new Map()
  for (const item of visible) {
    const section = item.metadata?.section || humanizeKey(item.key.split('.')[0])
    if (!groups.has(section)) groups.set(section, [])
    groups.get(section).push(item)
  }

  return (
    <section className="cms-content-section section" aria-label={title || 'Published content'}>
      <div className="container">
        {title && <h2 className="section-heading cms-content-heading">{title}</h2>}
        {[...groups.entries()].map(([section, sectionItems]) => (
          <div className="cms-content-group" key={section}>
            <h3 className="cms-content-group-title">{section}</h3>
            <div className="cms-content-list">
              {sectionItems.map((item) => {
                const content = renderContentValue(item)
                if (!content) return null
                const label = item.metadata?.label || humanizeKey(item.key)
                return (
                  <article className="cms-content-item" key={item.key}>
                    <span className="cms-content-label">{label}</span>
                    {content}
                  </article>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
