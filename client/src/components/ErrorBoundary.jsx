import { Component } from 'react'

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    const detail = error instanceof Error ? error.message : String(error)
    console.error('PAGEFORGE view error:', detail, error, info?.componentStack || info)
  }

  handleReload = () => {
    this.setState({ error: null })
    window.location.reload()
  }

  handleRetry = () => {
    this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children

    const detail = this.state.error instanceof Error ? this.state.error.message : ''

    return (
      <main className="admin-page admin-auth-status" role="alert">
        <div className="error-boundary">
          <span className="admin-kicker">PAGEFORGE</span>
          <h1>This view could not be loaded.</h1>
          <p>
            Something went wrong while displaying the page. Your content is safe — try again, or
            return to the public homepage.
          </p>
          {detail ? <p className="admin-muted">Error: {detail}</p> : null}
          <div className="error-boundary-actions">
            <button
              className="admin-button admin-button-primary"
              type="button"
              onClick={this.handleRetry}
            >
              Try again
            </button>
            <button
              className="admin-button admin-button-outline"
              type="button"
              onClick={this.handleReload}
            >
              Reload page
            </button>
            <a className="admin-button admin-button-outline" href="/">
              Public homepage
            </a>
          </div>
        </div>
      </main>
    )
  }
}

export default ErrorBoundary
