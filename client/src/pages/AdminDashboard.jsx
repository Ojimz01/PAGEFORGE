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
          This protected dashboard is read-only while website records, content management and
          publishing are being connected.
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
            The editor shell exists at <code>/admin/editor</code> and requires the same authorized
            administrator session.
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
