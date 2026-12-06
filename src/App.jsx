import { Routes, Route, Navigate, useParams } from 'react-router-dom'
import Navbar from './components/Navbar'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Home from './pages/Home'
import Workflow from './pages/Workflow'
import Ambulance from './pages/Ambulance'
import Kanban from './pages/Kanban'
import Analyzer from './pages/Analyzer'
import Impact from './pages/Impact'
import Automation from './pages/Automation'
import Beds from './pages/Beds'
import Extras from './pages/Extras'
import Status from './pages/Status'
import { useRole } from './context/RoleContext'
import { homeFor } from './data/access'

function StatusGuard({ children }) {
  const { user } = useRole()
  const { id } = useParams()
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'Patient' && String(user.caseId) !== id) {
    return <Navigate to={homeFor(user)} replace />
  }
  return children
}

export default function App() {
  const { user } = useRole()
  const guard = (path, page) => <ProtectedRoute path={path}>{page}</ProtectedRoute>

  return (
    <>
      {user && <Navbar />}
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/help" element={<Ambulance publicOnly />} />
        <Route path="/" element={guard('/', <Home />)} />
        <Route path="/workflow" element={guard('/workflow', <Workflow />)} />
        <Route path="/ambulance" element={guard('/ambulance', <Ambulance />)} />
        <Route path="/kanban" element={guard('/kanban', <Kanban />)} />
        <Route path="/analyzer" element={guard('/analyzer', <Analyzer />)} />
        <Route path="/impact" element={guard('/impact', <Impact />)} />
        <Route path="/automation" element={guard('/automation', <Automation />)} />
        <Route path="/beds" element={guard('/beds', <Beds />)} />
        <Route path="/extras" element={guard('/extras', <Extras />)} />
        <Route
          path="/status/:id"
          element={
            <StatusGuard>
              <Status />
            </StatusGuard>
          }
        />
        <Route path="*" element={<Navigate to={homeFor(user)} replace />} />
      </Routes>
    </>
  )
}