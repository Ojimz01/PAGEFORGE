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
    console.error('PAGEFORGE view error:', error, info)
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <main className="admin-page admin-auth-status" role="alert">
        <div className="error-boundary">
          <span className="admin-kicker">PAGEFORGE</span>
          <h1>This view could not be loaded.</h1>
          <p>
            Something went wrong while displaying the page. Your content is safe — reload to try
            again, or return to the public homepage.
          </p>
          <div className="error-boundary-actions">
            <button
              className="admin-button admin-button-primary"
              type="button"
              onClick={() => window.location.reload()}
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
