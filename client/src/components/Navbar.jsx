import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useCms } from '../cms/CmsProvider'

const navLinks = [
  { key: 'nav.features_label', label: 'Features', href: '#features' },
  { key: 'nav.how_label', label: 'How it works', href: '#how-it-works' },
  { key: 'nav.pricing_label', label: 'Pricing', href: '#pricing' },
]

function Navbar() {
  const { text } = useCms()
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const headerRef = useRef(null)
  const menuToggleRef = useRef(null)
  const location = useLocation()
  const links = navLinks.map((item) => ({ ...item, label: text(item.key, item.label) }))
  const signInLabel = text('nav.sign_in_label', 'Sign in')
  const getStartedLabel = text('nav.get_started_label', 'Get Started')

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return undefined

    const closeOnOutsideClick = (event) => {
      if (!headerRef.current?.contains(event.target)) setMenuOpen(false)
    }
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuToggleRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [menuOpen])

  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname, location.search])

  const go = (e, href) => {
    const target = document.querySelector(href)
    if (!target) {
      if (window.location.pathname !== '/') window.location.assign(`/${href}`)
      return
    }
    e.preventDefault()
    const offset = 84
    const top = target.getBoundingClientRect().top + window.scrollY - offset
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: Math.max(top, 0), behavior: reduced ? 'auto' : 'smooth' })
    setMenuOpen(false)
    window.history.pushState(null, '', href)
  }

  return (
    <header ref={headerRef} className={`site-header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container nav-bar">
        <a className="brand" href="#home" aria-label="PAGEFORGE home" onClick={(e) => go(e, '#home')}>
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 48 46" fill="none">
              <path d="M25.946 44.938c-.664.845-2.021.375-2.021-.698V33.937a2.26 2.26 0 0 0-2.262-2.262H10.287c-.92 0-1.456-1.04-.92-1.788l7.48-10.471c1.07-1.497 0-3.578-1.842-3.578H1.237c-.92 0-1.456-1.04-.92-1.788L10.013.474c.214-.297.556-.474.92-.474h28.894c.92 0 1.456 1.04.92 1.788l-7.48 10.471c-1.07 1.498 0 3.579 1.842 3.579h11.377c.943 0 1.473 1.088.89 1.83L25.947 44.94z" fill="currentColor" />
            </svg>
          </span>
          <span className="brand-name">PAGEFORGE</span>
        </a>

        <nav className="nav-desktop" aria-label="Primary navigation">
          {links.map((link) => (
            <a key={link.href} className="nav-link" href={link.href} onClick={(e) => go(e, link.href)}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <Link className="btn btn-ghost-dark btn-small sign-in-btn" to="/admin/login">
            {signInLabel}
          </Link>
          <a className="btn btn-primary btn-small" href="#get-started" onClick={(e) => go(e, '#get-started')}>
            {getStartedLabel}
            <svg className="btn-arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M3 8h10m0 0L9 4m4 4L9 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          <button
            ref={menuToggleRef}
            type="button"
            className={`menu-toggle ${menuOpen ? 'open' : ''}`}
            id="mobile-nav-toggle"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <span />
            <span />
          </button>
        </div>
      </div>

      <div className={`mobile-nav ${menuOpen ? 'open' : ''}`} id="mobile-nav" aria-hidden={!menuOpen}>
        <nav className="mobile-nav-inner" aria-label="Mobile navigation">
          {links.map((link) => (
            <a
              key={link.href}
              className="mobile-nav-link"
              href={link.href}
              tabIndex={menuOpen ? 0 : -1}
              onClick={(e) => go(e, link.href)}
            >
              {link.label}
            </a>
          ))}
          <div className="mobile-nav-actions">
            <Link
              className="btn btn-outline btn-block"
              to="/admin/login"
              tabIndex={menuOpen ? 0 : -1}
              onClick={() => setMenuOpen(false)}
            >
              {signInLabel}
            </Link>
            <a
              className="btn btn-primary btn-block"
              href="#get-started"
              tabIndex={menuOpen ? 0 : -1}
              onClick={(e) => go(e, '#get-started')}
            >
              {getStartedLabel}
            </a>
          </div>
        </nav>
      </div>
    </header>
  )
}

export default Navbar
