import { useCms } from '../cms/CmsProvider'

const steps = [
  {
    number: '01',
    title: 'Connect your site.',
    description:
      'Link an existing website to PAGEFORGE and identify the content your team needs to manage.',
  },
  {
    number: '02',
    title: 'Edit the content.',
    description:
      'Select a field — a heading, paragraph, image, price or link — and change it in the visual editor.',
  },
  {
    number: '03',
    title: 'Publish the change.',
    description:
      'Save and publish. The connected website updates with the new content, without a source-code edit.',
  },
]

function HowItWorks() {
  const { text } = useCms()
  return (
    <section className="how section" id="how-it-works" aria-labelledby="how-heading">
      <div className="container">
        <div className="how-head reveal">
          <p className="eyebrow">
            <span className="eyebrow-line" aria-hidden="true" />
            How it works
          </p>
          <h2 className="section-heading" id="how-heading">
            Three steps from <span className="serif">{text('how.heading_highlight', 'Rice')}</span> to Yam.
          </h2>
          <p className="section-lead">
            {text('how.lead', 'The same flow works for a single word or an entire page of content.')}
          </p>
        </div>

        <div className="steps-grid">
          {steps.map((step, index) => (
            <article className={`step reveal reveal-delay-${index + 1}`} key={step.number}>
              <div className="step-number">{step.number}</div>
              <h3 className="step-title">{step.title}</h3>
              <p className="step-description">{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default HowItWorks
