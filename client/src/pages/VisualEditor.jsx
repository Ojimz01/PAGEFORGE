import AdminFrame from '../components/admin/AdminFrame'

const contentTree = [
  ['Homepage', 'Page'],
  ['Hero heading', 'Text'],
  ['Introduction', 'Paragraph'],
  ['Primary button', 'Link'],
  ['Featured image', 'Image'],
]

const properties = [
  ['Field type', 'Not connected'],
  ['Draft', 'Stage 4'],
  ['Preview', 'Stage 4'],
  ['Publish', 'Stage 5'],
]

function VisualEditor() {
  return (
    <AdminFrame title="Visual editor" current="editor">
      <div className="admin-content-head">
        <span className="admin-kicker">Visual editing workspace</span>
        <h1>Edit what visitors see.</h1>
        <p>
          This shell shows the intended editor composition. No content is selectable or editable in
          Stage 1, and no save or publish control is presented because none is connected yet.
        </p>
      </div>

      <div className="editor-shell">
        <aside className="editor-pane" aria-label="Content structure placeholder">
          <p className="editor-pane-title">Content structure</p>
          {contentTree.map(([label, type]) => (
            <div className="editor-placeholder-row" key={label}>
              <span>{label}</span>
              <span>{type}</span>
            </div>
          ))}
        </aside>

        <section className="editor-canvas" aria-label="Website preview placeholder">
          <div className="editor-canvas-inner">
            <h2>Your content lives here.</h2>
            <p>
              A real connected website preview will appear in this canvas. Administrators will select
              an element, change it in the panel and see the result before publishing.
            </p>
            <span className="editor-canvas-note">Preview · not connected</span>
          </div>
        </section>

        <aside className="editor-pane" aria-label="Properties placeholder">
          <p className="editor-pane-title">Properties</p>
          {properties.map(([label, value]) => (
            <div className="editor-placeholder-row" key={label}>
              <span>{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </aside>
      </div>
    </AdminFrame>
  )
}

export default VisualEditor
