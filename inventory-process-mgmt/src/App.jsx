import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import Layout from './components/Layout';

// Lazy load all pages
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ItemsMaster = lazy(() => import('./pages/items/ItemsMaster'));
const Inward = lazy(() => import('./pages/inventory/Inward'));
const Issue = lazy(() => import('./pages/inventory/Issue'));
const ProductionTracker = lazy(() => import('./pages/production/ProductionTracker'));
const AlRodTracker = lazy(() => import('./pages/production/AlRodTracker'));
const SheetCheck = lazy(() => import('./pages/production/SheetCheck'));
const Inspection = lazy(() => import('./pages/inspection/Inspection'));
const Tenders = lazy(() => import('./pages/orders/Tenders'));
const Reports = lazy(() => import('./pages/reports/Reports'));
const Settings = lazy(() => import('./pages/Settings'));

const spinnerStyle = {
  width: '40px',
  height: '40px',
  border: '3px solid rgba(108, 99, 255, 0.3)',
  borderTopColor: '#6c63ff',
  borderRadius: '50%',
  animation: 'spin 0.8s linear infinite',
};

const FullPageLoader = () => (
  <div style={{
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0f1117',
    flexDirection: 'column',
    gap: '1rem',
  }}>
    <div style={spinnerStyle} />
    <p style={{ color: '#64748b', fontSize: '0.875rem' }}>Loading...</p>
  </div>
);

const LoadingFallback = () => (
  <div style={{ padding: '2rem', display: 'flex', justifyContent: 'center' }}>
    <div style={spinnerStyle} />
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;

  return <Layout>{children}</Layout>;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            {/* Public */}
            <Route path="/login" element={<Login />} />

            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Protected pages */}
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/items" element={<ProtectedRoute><ItemsMaster /></ProtectedRoute>} />
            <Route path="/inventory/inward" element={<ProtectedRoute><Inward /></ProtectedRoute>} />
            <Route path="/inventory/issue" element={<ProtectedRoute><Issue /></ProtectedRoute>} />
            <Route path="/production/tracker" element={<ProtectedRoute><ProductionTracker /></ProtectedRoute>} />
            <Route path="/production/al-rod" element={<ProtectedRoute><AlRodTracker /></ProtectedRoute>} />
            <Route path="/production/check" element={<ProtectedRoute><SheetCheck /></ProtectedRoute>} />
            <Route path="/inspection" element={<ProtectedRoute><Inspection /></ProtectedRoute>} />
            <Route path="/tenders" element={<ProtectedRoute><Tenders /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
