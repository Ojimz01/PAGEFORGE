import { useEffect } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Features from './components/Features'
import HowItWorks from './components/HowItWorks'
import Pricing from './components/Pricing'
import FinalCTA from './components/FinalCTA'
import Footer from './components/Footer'
import ContentItems, { humanizeKey } from './cms/ContentItems'
import { CmsProvider, asImage, useCms } from './cms/CmsProvider'
import './App.css'
import './cms.css'

function PublicSite() {
  const { extraContent } = useCms()

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (prefersReduced.matches) return

    const elements = document.querySelectorAll('.reveal')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    )

    elements.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  const customItems = extraContent.map(([key, value]) => ({
    key,
    value,
    type: asImage(value) ? 'image' : typeof value === 'object' ? 'json' : 'text',
    metadata: { section: humanizeKey(key.split('.')[0]) },
  }))

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        <Hero />
        <Features />
        <HowItWorks />
        <Pricing />
        <FinalCTA />
        <ContentItems items={customItems} title="More from this site" />
      </main>
      <Footer />
    </div>
  )
}

function App() {
  return (
    <CmsProvider>
      <PublicSite />
    </CmsProvider>
  )
}

export default App
