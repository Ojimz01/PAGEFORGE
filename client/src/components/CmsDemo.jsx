import { useEffect, useState } from 'react'
import { useCms } from '../cms/CmsProvider'

const presets = [
  { label: 'Rice', value: 'Rice' },
  { label: 'Yam', value: 'Yam' },
  { label: 'Plantain', value: 'Plantain' },
]

function CmsDemo() {
  const { text } = useCms()
  const publishedSpecial = text('demo.special', 'Rice')
  const [value, setValue] = useState(publishedSpecial)
  const [status, setStatus] = useState('Draft saved locally')

  useEffect(() => {
    setValue(publishedSpecial)
    setStatus('Draft saved locally')
  }, [publishedSpecial])

  const handleChange = (next) => {
    setValue(next)
    setStatus(next === publishedSpecial ? 'Draft saved locally' : 'Unpublished change')
  }

  return (
    <div className="cms-demo" id="demo">
      <div className="demo-window">
        <div className="demo-titlebar">
          <div className="demo-titlebar-left">
            <span className="demo-window-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="demo-titlebar-title">PAGEFORGE / Content editor</span>
          </div>
          <span className="demo-titlebar-connection">
            <span className="connection-dot" aria-hidden="true" />
            <span>restaurant-demo.pf.site</span>
          </span>
        </div>

        <div className="demo-body">
          {/* CMS side */}
          <div className="demo-cms">
            <div className="cms-panel-head">
              <p className="cms-panel-kicker">Connected site</p>
              <p className="cms-panel-title">Menu content</p>
            </div>

            <div className="cms-tree">
              <div className="cms-tree-item root">
                <span className="tree-icon" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none">
                    <path d="M3 3h10v10H3z" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </span>
                <span>Homepage</span>
              </div>
              <div className="cms-tree-item active">
                <span className="tree-icon" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none">
                    <path d="M3 4h10M3 8h7M3 12h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </span>
                <span>Today&apos;s special</span>
              </div>
              <div className="cms-tree-item disabled">
                <span className="tree-icon" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none">
                    <path d="M3 4h10M3 8h7M3 12h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                  </svg>
                </span>
                <span>About</span>
              </div>
            </div>

            <div className="cms-editor">
              <div className="field-head">
                <label className="field-label" htmlFor="content-value">
                  Special of the day
                </label>
                <span className="field-type">Text field</span>
              </div>
              <div className="input-wrap">
                <input
                  id="content-value"
                  className="demo-input"
                  type="text"
                  value={value}
                  maxLength={24}
                  onChange={(e) => handleChange(e.target.value)}
                  aria-describedby="demo-status"
                  aria-label="Edit the special of the day text"
                />
                <span className="input-count">{value.length}/24</span>
              </div>
              <p className="field-hint">Type to edit the connected website content.</p>

              <div className="preset-row" role="group" aria-label="Example content values">
                {presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className={`demo-chip ${value === preset.value ? 'active' : ''}`}
                    onClick={() => handleChange(preset.value)}
                    aria-pressed={value === preset.value}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="cms-footer">
              <p className="cms-status" id="demo-status" role="status" aria-live="polite">
                <span className={`status-dot ${status !== 'Draft saved locally' ? 'pending' : ''}`} aria-hidden="true" />
                {status}
              </p>
              <button
                type="button"
                className="demo-publish"
                onClick={() => setStatus('Preview updated · publish is not connected')}
              >
                Update preview
              </button>
            </div>
          </div>

          {/* Arrow */}
          <div className="demo-connector" aria-hidden="true">
            <span className="connector-label">sync</span>
            <svg viewBox="0 0 50 12" fill="none">
              <path d="M1 6h46m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          {/* Live site side */}
          <div className="demo-live">
            <div className="live-head">
              <span className="live-kicker">Live preview</span>
              <span className="live-updated">Updated instantly</span>
            </div>

            <div className="browser-frame">
              <div className="browser-chrome">
                <span className="browser-url">restaurant-demo.pf.site</span>
                <span className="browser-lock" aria-hidden="true">
                  <svg viewBox="0 0 12 12" fill="none">
                    <rect x="2.5" y="5.5" width="7" height="5" rx="1" stroke="currentColor" strokeWidth="1" />
                    <path d="M4.2 5.5V4a1.8 1.8 0 0 1 3.6 0v1.5" stroke="currentColor" strokeWidth="1" />
                  </svg>
                </span>
              </div>

              <div className="site-preview">
                <div className="site-nav">
                  <span className="site-logo">SUNDAY KITCHEN</span>
                  <div className="site-nav-links" aria-hidden="true">
                    <span>Menu</span>
                    <span>About</span>
                    <span>Visit</span>
                  </div>
                </div>

                <div className="site-hero">
                  <div className="site-hero-copy">
                    <p className="site-overline">TODAY&apos;S SPECIAL</p>
                    <h3 className="site-dish">
                      <span key={value} className="dish-value">{value || 'Your dish'}</span>
                    </h3>
                    <p className="site-desc">
                      Slow-cooked, served fresh, and made to feel like home.
                    </p>
                    <div className="site-cta-row">
                      <span className="site-btn">Reserve a table</span>
                      <span className="site-price">$14</span>
                    </div>
                  </div>
                  <div className="site-art" aria-hidden="true">
                    <div className="plate">
                      <div className="plate-inner">
                        <div className="food-shape">
                          <span />
                          <span />
                          <span />
                        </div>
                      </div>
                    </div>
                    <div className="art-label">SUNDAY / KITCHEN</div>
                  </div>
                </div>
              </div>
            </div>

            <p className="live-caption">
              No source code. No redeploy. The connected site reflects the edit.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CmsDemo
