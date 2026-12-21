import CmsDemo from './CmsDemo'

function Hero() {
  return (
    <section className="hero" id="home">
      <div className="container hero-inner">
        <div className="hero-copy">
          <p className="eyebrow reveal">
            <span className="eyebrow-line" aria-hidden="true" />
            Visual CMS · Built for administrators
          </p>
          <h1 className="hero-title reveal reveal-delay-1">
            Your website.
            <br />
            <span className="hero-serif">Your content.</span>
            <br />
            Your control.
          </h1>
          <p className="hero-lead reveal reveal-delay-2">
            PAGEFORGE connects to the website you already have. Edit the words,
            images, prices and links your visitors see — visually, without
            opening a single source file.
          </p>
          <div className="hero-actions reveal reveal-delay-3">
            <a className="btn btn-primary" href="#demo">
              Try the demo
              <svg className="btn-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 8h10m0 0L9 4m4 4L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
            <a className="btn btn-outline" href="#how-it-works">
              See how it works
            </a>
          </div>
          <p className="hero-footnote reveal reveal-delay-4">
            No code. No redeploy. Just the content, updated.
          </p>
        </div>

        <aside className="hero-side reveal reveal-delay-2" aria-label="What you can edit">
          <p className="hero-side-kicker">One system. Every piece of content.</p>
          <ul className="hero-side-list">
            <li>
              <span className="side-index">01</span>
              <span>Headings &amp; paragraphs</span>
            </li>
            <li>
              <span className="side-index">02</span>
              <span>Images &amp; prices</span>
            </li>
            <li>
              <span className="side-index">03</span>
              <span>Links &amp; buttons</span>
            </li>
            <li>
              <span className="side-index">04</span>
              <span>Pages &amp; sections</span>
            </li>
          </ul>
          <p className="hero-side-note">Built for the people who own the content, not just the code.</p>
        </aside>
      </div>

      <div className="container hero-demo-wrap reveal reveal-delay-3">
        <CmsDemo />
      </div>
    </section>
  )
}

export default Hero
