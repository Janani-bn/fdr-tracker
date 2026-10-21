import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import InstitutionDashboard from './pages/InstitutionDashboard';
import SubmitFDR from './pages/SubmitFDR';
import FDRDetail from './pages/FDRDetail';
import AdminDashboard from './pages/AdminDashboard';
import Reports from './pages/Reports';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'aicte_admin' ? '/admin' : '/dashboard'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={
            <ProtectedRoute role="institution"><InstitutionDashboard /></ProtectedRoute>
          } />
          <Route path="/submit" element={
            <ProtectedRoute role="institution"><SubmitFDR /></ProtectedRoute>
          } />
          <Route path="/fdr/:id" element={
            <ProtectedRoute><FDRDetail /></ProtectedRoute>
          } />
          <Route path="/admin" element={
            <ProtectedRoute role="aicte_admin"><AdminDashboard /></ProtectedRoute>
          } />
          <Route path="/reports" element={
            <ProtectedRoute role="aicte_admin"><Reports /></ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
