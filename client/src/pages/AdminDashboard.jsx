import { Link } from 'react-router-dom'
import AdminFrame from '../components/admin/AdminFrame'

const cards = [
  {
    id: '01',
    title: 'Websites',
    text: 'Connect and manage the websites whose content administrators will edit.',
    status: 'Planned · Stage 3',
  },
  {
    id: '02',
    title: 'Pages & content',
    text: 'Define headings, paragraphs, images, prices, links and other editable fields.',
    status: 'Planned · Stage 3',
  },
  {
    id: '03',
    title: 'Publishing',
    text: 'Save drafts, review changes and publish approved content to a connected site.',
    status: 'Planned · Stage 5',
  },
]

function AdminDashboard() {
  return (
    <AdminFrame title="Overview" current="dashboard">
      <div className="admin-content-head">
        <span className="admin-kicker">Administration dashboard</span>
        <h1>Content operations, in one place.</h1>
        <p>
          This is the protected dashboard shell. It is intentionally read-only in Stage 1 because no
          administrator session, website record or publishing service exists yet.
        </p>
      </div>

      <div className="admin-grid">
        {cards.map((card) => (
          <article className="admin-card" key={card.id}>
            <span className="admin-card-index">{card.id}</span>
            <h2>{card.title}</h2>
            <p>{card.text}</p>
            <span className="admin-card-foot">{card.status}</span>
          </article>
        ))}
      </div>

      <div className="admin-callout">
        <div>
          <h2>Visual editor route is reserved</h2>
          <p>
            The editor shell exists at <code>/admin/editor</code>. Like this dashboard, it stays
            behind the access gate until real administrator authentication is implemented.
          </p>
        </div>
        <Link className="admin-button admin-button-outline" to="/admin/editor">
          Open editor shell
        </Link>
      </div>
    </AdminFrame>
  )
}

export default AdminDashboard
