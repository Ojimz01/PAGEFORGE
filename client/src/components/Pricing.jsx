import { useCms } from '../cms/CmsProvider'

const plans = [
  {
    name: 'Starter',
    price: '$0',
    note: 'For one site and one editor.',
    features: ['1 connected site', 'Content fields & sections', 'Live preview', 'Community support'],
  },
  {
    name: 'Studio',
    price: '$24',
    note: 'For teams managing live content.',
    features: ['Up to 5 connected sites', 'Images, prices & links', 'Publishing workflow', 'Priority support'],
    highlighted: true,
  },
  {
    name: 'Agency',
    price: '$64',
    note: 'For multiple clients and sites.',
    features: ['Unlimited sites', 'Team roles & permissions', 'Reusable content models', 'Dedicated onboarding'],
  },
]

function Pricing() {
  const { text } = useCms()
  return (
    <section className="pricing section" id="pricing" aria-labelledby="pricing-heading">
      <div className="container">
        <div className="pricing-head reveal">
          <p className="eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            Pricing
          </p>
          <h2 className="section-heading" id="pricing-heading">
            Straightforward plans.
            <br />
            <span className="serif">{text('pricing.heading_2', 'Illustrative pricing.')}</span>
          </h2>
          <p className="section-lead">
            {text(
              'pricing.lead',
              'These plans communicate the intended direction of the product. No payment or checkout is connected in this preview.',
            )}
          </p>
        </div>

        <div className="plans">
          {plans.map((plan, index) => (
            <article className={`plan reveal reveal-delay-${index + 1} ${plan.highlighted ? 'highlighted' : ''}`} key={plan.name}>
              {plan.highlighted && <span className="plan-flag">Most popular</span>}
              <div className="plan-name">{plan.name}</div>
              <div className="plan-price">
                <span>{plan.price}</span>
                <small>/mo</small>
              </div>
              <p className="plan-note">{plan.note}</p>
              <ul className="plan-list">
                {plan.features.map((f) => (
                  <li key={f}>
                    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                      <path d="M3.5 8.5l3 3 6-6.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <a className={`btn btn-block ${plan.highlighted ? 'btn-primary' : 'btn-outline'}`} href="#get-started">
                Get started
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default Pricing
