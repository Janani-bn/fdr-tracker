import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ADMIN_ROLES = ['aicte_admin', 'verifier', 'approver', 'super_admin'];

export default function ProtectedRoute({ children, role, adminOnly }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex justify-center items-center h-screen text-gray-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  if (adminOnly && !ADMIN_ROLES.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
