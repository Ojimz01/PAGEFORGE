import { useCms } from '../cms/CmsProvider'

const capabilities = [
  {
    id: '01',
    title: 'Content lives outside the code.',
    description:
      'PAGEFORGE maps the content on your existing website into an editable structure. Your team works with fields and sections, not files and deployments.',
    detail: 'Text · Images · Prices · Links',
  },
  {
    id: '02',
    title: 'See every change in context.',
    description:
      'Edit in one pane and watch the connected site respond in the other. What you change is what visitors see — before and after you publish.',
    detail: 'Live preview · Visual feedback',
  },
  {
    id: '03',
    title: 'Publish when you are ready.',
    description:
      'Keep drafts, review changes and publish from one place. Updating a single dish, heading or price no longer needs a developer.',
    detail: 'Draft · Review · Publish',
  },
]

function Features() {
  const { text } = useCms()
  return (
    <section className="features section" id="features" aria-labelledby="features-heading">
      <div className="container">
        <div className="features-intro reveal">
          <p className="eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            What PAGEFORGE does
          </p>
          <h2 className="section-heading" id="features-heading">
            {text('features.heading_1', 'Built to manage content,')}
            <br />
            <span className="serif">{text('features.heading_2', 'not rebuild websites.')}</span>
          </h2>
        </div>

        <div className="features-layout">
          <div className="feature-note reveal reveal-delay-1">
            <span className="feature-note-mark" aria-hidden="true">PF</span>
            <p>
              A visual layer between the people who manage a website and the
              code that powers it.
            </p>
          </div>

          <div className="feature-rows">
            {capabilities.map((item, index) => (
              <article className={`feature-row reveal reveal-delay-${index + 1}`} key={item.id}>
                <span className="feature-id">{item.id}</span>
                <div className="feature-main">
                  <h3 className="feature-title">{item.title}</h3>
                  <p className="feature-description">{item.description}</p>
                  <span className="feature-detail">{item.detail}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Features
