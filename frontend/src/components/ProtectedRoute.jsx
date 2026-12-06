import { Navigate } from 'react-router-dom'
import { useRole } from '../context/RoleContext'
import { canAccess, homeFor } from '../data/access'

export default function ProtectedRoute({ path, children }) {
  const { user, role } = useRole()
  if (!user) return <Navigate to="/login" replace />
  if (!canAccess(role, path)) return <Navigate to={homeFor(user)} replace />
  return children
}