import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { PredictionCenterPage } from './pages/PredictionCenterPage';
import { SafetyAlertsPage } from './pages/SafetyAlertsPage';
import { DeviceManagementPage } from './pages/DeviceManagementPage';
import { AnalyticsReportsPage } from './pages/AnalyticsReportsPage';
import { SystemDiagnosticsPage } from './pages/SystemDiagnosticsPage';
import { SettingsPage } from './pages/SettingsPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090B0E] font-mono text-sm text-slate-400">
        Verifying session...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  if (user?.role !== 'admin') {
    return <Navigate to="/app" replace />;
  }
  return <>{children}</>;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<CommandCenterPage />} />
            <Route path="monitoring" element={<LiveMonitoringPage />} />
            <Route path="predictions" element={<PredictionCenterPage />} />
            <Route path="safety" element={<SafetyAlertsPage />} />
            <Route path="devices" element={<DeviceManagementPage />} />
            <Route path="analytics" element={<AnalyticsReportsPage />} />
            <Route
              path="diagnostics"
              element={
                <AdminRoute>
                  <SystemDiagnosticsPage />
                </AdminRoute>
              }
            />
            <Route path="settings" element={<SettingsPage />} />
            {/* Legacy route redirects */}
            <Route path="topology" element={<Navigate to="/app/diagnostics" replace />} />
            <Route path="qnx" element={<Navigate to="/app/diagnostics" replace />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
