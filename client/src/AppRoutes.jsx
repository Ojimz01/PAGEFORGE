import { Route, Routes } from 'react-router-dom'
import App from './App.jsx'
import AdminRouteGate from './components/AdminRouteGate'
import AdminDashboard from './pages/AdminDashboard'
import AdminLogin from './pages/AdminLogin'
import NotFound from './pages/NotFound'
import VisualEditor from './pages/VisualEditor'
import './admin.css'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<App />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin"
        element={
          <AdminRouteGate>
            <AdminDashboard />
          </AdminRouteGate>
        }
      />
      <Route
        path="/admin/editor"
        element={
          <AdminRouteGate>
            <VisualEditor />
          </AdminRouteGate>
        }
      />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default AppRoutes
