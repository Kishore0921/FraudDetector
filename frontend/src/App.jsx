import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';

// Pages
import DashboardPage from './pages/DashboardPage';
import TransactionAnalysisPage from './pages/TransactionAnalysisPage';
import HistoryPage from './pages/HistoryPage';
import MonitoringPage from './pages/MonitoringPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ModelComparisonPage from './pages/ModelComparisonPage';
import ModelEvaluationPage from './pages/ModelEvaluationPage';
import MLLaboratoryPage from './pages/MLLaboratoryPage';
import SimulationPage from './pages/SimulationPage';
import SystemManagementPage from './pages/SystemManagementPage';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Console Routes with Layout (Sidebar + Navbar) */}
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/transaction-analysis" element={<TransactionAnalysisPage />} />
          <Route path="/predict" element={<Navigate to="/transaction-analysis" replace />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/monitoring" element={<MonitoringPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/models/laboratory" element={<MLLaboratoryPage />} />
          <Route path="/models/compare" element={<ModelComparisonPage />} />
          <Route path="/models/evaluation" element={<ModelEvaluationPage />} />
          <Route path="/simulation" element={<SimulationPage />} />
          <Route path="/system-management" element={<SystemManagementPage />} />
          <Route path="/admin" element={<Navigate to="/system-management" replace />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
