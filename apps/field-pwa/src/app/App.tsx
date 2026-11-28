import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { initializeAuth } from '../services/auth';
import { syncPending } from '../services/sync';
import { Layout } from '../components/Layout';
import { SessionPage } from '../features/SessionPage';
import { MonitoringPage } from '../features/MonitoringPage';
import { ExportPage } from '../features/ExportPage';
import { SettingsPage } from '../features/SettingsPage';
export function App() {
  useEffect(() => {
    initializeAuth().catch(console.error);
    const run = () => syncPending().catch(console.error);
    run();
    addEventListener('online', run);
    return () => removeEventListener('online', run);
  }, []);
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<SessionPage />} />
        <Route path="monitor" element={<MonitoringPage />} />
        <Route path="export" element={<ExportPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
