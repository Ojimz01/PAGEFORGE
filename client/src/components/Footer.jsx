import { useCms } from '../cms/CmsProvider'

const groups = {
  Product: [
    { label: 'Features', href: '#features' },
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Demo', href: '#demo' },
    { label: 'Pricing', href: '#pricing' },
  ],
  Company: [
    { label: 'About', href: '#home' },
    { label: 'Contact', href: 'mailto:hello@pageforge.app' },
    { label: 'Get started', href: '#get-started' },
  ],
  Legal: [
    { label: 'Privacy', href: '#home' },
    { label: 'Terms', href: '#home' },
  ],
}

function Footer() {
  const { text } = useCms()
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <a className="brand" href="#home" aria-label="PAGEFORGE home">
              <span className="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 48 46" fill="none">
                  <path d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" fill="currentColor" />
                </svg>
              </span>
              <span className="brand-name">PAGEFORGE</span>
            </a>
            <p className="footer-line">{text('footer.line', 'Visual content management for websites that already exist.')}</p>
            <p className="footer-copyright">© {new Date().getFullYear()} PAGEFORGE. All rights reserved.</p>
          </div>
          <div className="footer-nav">
            {Object.entries(groups).map(([title, links]) => (
              <div className="footer-group" key={title}>
                <p className="footer-group-title">{title}</p>
                <ul>
                  {links.map((link) => (
                    <li key={link.label}>
                      <a className="footer-link" href={link.href}>{link.label}</a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </footer>
  )
}

export default Footer
