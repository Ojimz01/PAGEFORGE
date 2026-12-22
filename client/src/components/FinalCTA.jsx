import { useCms } from '../cms/CmsProvider'

function FinalCTA() {
  const { text, link } = useCms()
  return (
    <section className="final-cta section" id="get-started" aria-labelledby="cta-heading">
      <div className="container">
        <div className="final-panel reveal">
          <div className="final-meta">Still editing content in source code?</div>
          <h2 className="section-heading final-heading" id="cta-heading">
            {text('cta.heading', 'Give your content a place of its own.')}
          </h2>
          <p className="section-lead final-lead">
            {text(
              'cta.lead',
              'PAGEFORGE is being shaped for teams who need to move quickly without waiting on code changes. Explore the direction, try the demonstration and see what visual content management can feel like.',
            )}
          </p>
          <div className="final-actions">
            <a className="btn btn-primary" href={link('cta.link_href', 'mailto:hello@pageforge.app')}>
              {text('cta.link_label', 'Get in touch')}
              <svg className="btn-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8h10m0 0L9 4m4 4L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <a className="btn btn-outline" href="#demo">Explore the demo</a>
          </div>
        </div>
      </div>
    </section>
  )
}

export default FinalCTA
