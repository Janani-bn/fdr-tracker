import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import InstitutionDashboard from './pages/InstitutionDashboard';
import SubmitFDR from './pages/SubmitFDR';
import FDRDetail from './pages/FDRDetail';
import AdminDashboard from './pages/AdminDashboard';
import Reports from './pages/Reports';
import ReleaseRequest from './pages/ReleaseRequest';
import ReleaseRequestsAdmin from './pages/ReleaseRequestsAdmin';
import AuditLog from './pages/AuditLog';
import AlertSettings from './pages/AlertSettings';
import Notifications from './pages/Notifications';
import RiskQueue from './pages/RiskQueue';

const ADMIN_ROLES = ['aicte_admin', 'verifier', 'approver', 'super_admin'];

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ADMIN_ROLES.includes(user.role) ? '/admin' : '/dashboard'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex flex-col min-h-screen">
        <Navbar />
        <main className="flex-1">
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
          <Route path="/release-request/:fdrId" element={
            <ProtectedRoute role="institution"><ReleaseRequest /></ProtectedRoute>
          } />
          <Route path="/fdr/:id" element={
            <ProtectedRoute><FDRDetail /></ProtectedRoute>
          } />
          <Route path="/admin" element={
            <ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>
          } />
          <Route path="/reports" element={
            <ProtectedRoute adminOnly><Reports /></ProtectedRoute>
          } />
          <Route path="/admin/release-requests" element={
            <ProtectedRoute adminOnly><ReleaseRequestsAdmin /></ProtectedRoute>
          } />
          <Route path="/admin/audit-log" element={
            <ProtectedRoute adminOnly><AuditLog /></ProtectedRoute>
          } />
          <Route path="/admin/alert-settings" element={
            <ProtectedRoute adminOnly><AlertSettings /></ProtectedRoute>
          } />
          <Route path="/admin/risk-queue" element={
            <ProtectedRoute adminOnly><RiskQueue /></ProtectedRoute>
          } />
          <Route path="/notifications" element={
            <ProtectedRoute><Notifications /></ProtectedRoute>
          } />
        </Routes>
        </main>
        <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
