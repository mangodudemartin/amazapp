import { useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { initializeAuth } from '../services/auth';
import { syncPending } from '../services/sync';
import { Layout } from '../components/Layout';
import { SessionPage } from '../features/SessionPage';
import { MonitoringPage } from '../features/MonitoringPage';
import { ExportPage } from '../features/ExportPage';
import { SettingsPage } from '../features/SettingsPage';
import { ShoulderDystociaPage } from '../features/ShoulderDystociaPage';
import { ResuscitationPage } from '../features/ResuscitationPage';
import { PphPage } from '../features/PphPage';
import { ContractionsPage } from '../features/ContractionsPage';
import { EmergencyPage } from '../features/EmergencyPage';
import { CorrectionsPage } from '../features/CorrectionsPage';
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
        <Route path="shoulder" element={<ShoulderDystociaPage />} />
        <Route path="resuscitation" element={<ResuscitationPage />} />
        <Route path="pph" element={<PphPage />} />
        <Route path="monitor" element={<MonitoringPage />} />
        <Route path="contractions" element={<ContractionsPage />} />
        <Route path="emergency" element={<EmergencyPage />} />
        <Route path="export" element={<ExportPage />} />
        <Route path="corrections" element={<CorrectionsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
