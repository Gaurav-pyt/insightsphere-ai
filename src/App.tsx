import { useState, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import type { TabType } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { DataHubView } from './components/datahub/DataHubView';
import { DataPrepView } from './components/dataprep/DataPrepView';
import { NLQueryView } from './components/nlquery/NLQueryView';
import { ForecastingView } from './components/forecasting/ForecastingView';
import { AnomaliesView } from './components/anomalies/AnomaliesView';
import { CorrelationView } from './components/correlation/CorrelationView';
import { WhatIfView } from './components/whatif/WhatIfView';
import { ReportGeneratorView } from './components/reports/ReportGeneratorView';
import { AlertsView } from './components/alerts/AlertsView';
import { TeamView } from './components/team/TeamView';
import { ApiKeyModal } from './components/modals/ApiKeyModal';
import { WidgetModal } from './components/modals/WidgetModal';
import { SupabaseConfigModal } from './components/modals/SupabaseConfigModal';
import { AiDrawer } from './components/ai/AiDrawer';
import { LoginPage } from './components/auth/LoginPage';
import { useAuth } from './context/AuthContext';

import {
  initialDataSources,
  sampleDatasets,
  sampleTeamMembers,
  initialAlertRules,
} from './data/sampleDatasets';
import type { Dataset, DashboardWidget, UserRole, UserMember, AlertRule, DataSource } from './types/bi';
import { Sparkles } from 'lucide-react';

export function App() {
  const { user, loading } = useAuth();

  const [userRole, setUserRole] = useState<UserRole>('admin');
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');

  const [datasets, setDatasets] = useState<Dataset[]>(sampleDatasets);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>(sampleDatasets[0].id);

  const [dataSources, setDataSources] = useState<DataSource[]>(initialDataSources);
  const [teamMembers, setTeamMembers] = useState<UserMember[]>(sampleTeamMembers);
  const [alertRules, setAlertRules] = useState<AlertRule[]>(initialAlertRules);
  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);

  const [dateRange, setDateRange] = useState<string>('q3_2026');
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
  const [isWidgetModalOpen, setIsWidgetModalOpen] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);

  // Synchronize user role from auth user when user changes
  useEffect(() => {
    if (user?.role) {
      setUserRole(user.role);
    }
  }, [user]);

  const selectedDataset = datasets.find((d) => d.id === selectedDatasetId) || datasets[0];

  const handleAddDataset = (newDs: Dataset) => {
    setDatasets((prev) => [newDs, ...prev]);
  };

  const handleAddDataSource = (newSource: DataSource) => {
    setDataSources((prev) => [newSource, ...prev]);
  };

  const handleUpdateDataset = (updatedDs: Dataset) => {
    setDatasets((prev) => prev.map((d) => (d.id === updatedDs.id ? updatedDs : d)));
  };

  const handleAddWidget = (widget: DashboardWidget) => {
    setWidgets((prev) => [...prev, widget]);
  };

  const handleAddAlertRule = (rule: AlertRule) => {
    setAlertRules((prev) => [rule, ...prev]);
  };

  const handleAddMember = (newMember: UserMember) => {
    setTeamMembers((prev) => [...prev, newMember]);
  };

  const handleUpdateMemberRole = (id: string, newRole: UserRole) => {
    setTeamMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, role: newRole } : m))
    );
  };

  // Loading spinner during auth check
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-100 font-sans">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-xl shadow-blue-500/30 animate-pulse">
            <Sparkles className="w-8 h-8 text-white" />
          </div>
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-2xl text-white">InsightSphere</span>
            <span className="text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30 px-2 py-0.5 rounded-full uppercase">
              AI
            </span>
          </div>
          <p className="text-xs text-slate-400">Verifying Supabase Session...</p>
        </div>
      </div>
    );
  }

  // Render Login Page if user is not logged in
  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-500 selection:text-white">
      <Header
        currentRole={userRole}
        setCurrentRole={setUserRole}
        datasets={datasets}
        selectedDatasetId={selectedDatasetId}
        setSelectedDatasetId={setSelectedDatasetId}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
        onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
        onToggleAiDrawer={() => setIsAiDrawerOpen(!isAiDrawerOpen)}
        dateRange={dateRange}
        setDateRange={setDateRange}
      />

      <div className="flex-1 flex overflow-hidden">
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          userRole={userRole}
          anomalyCount={1}
        />

        <main className="flex-1 p-6 overflow-y-auto max-w-[1600px] mx-auto w-full">
          {activeTab === 'dashboard' && (
            <DashboardView
              dataset={selectedDataset}
              userRole={userRole}
              widgets={widgets}
              onOpenAddWidget={() => setIsWidgetModalOpen(true)}
              dateRange={dateRange}
            />
          )}

          {activeTab === 'datahub' && (
            <DataHubView
              dataSources={dataSources}
              onAddDataSource={handleAddDataSource}
              datasets={datasets}
              selectedDataset={selectedDataset}
              onSelectDataset={setSelectedDatasetId}
              onAddDataset={handleAddDataset}
              userRole={userRole}
            />
          )}

          {activeTab === 'dataprep' && (
            <DataPrepView
              dataset={selectedDataset}
              onUpdateDataset={handleUpdateDataset}
              userRole={userRole}
            />
          )}

          {activeTab === 'nlquery' && (
            <NLQueryView dataset={selectedDataset} />
          )}

          {activeTab === 'forecasting' && (
            <ForecastingView dataset={selectedDataset} />
          )}

          {activeTab === 'anomalies' && (
            <AnomaliesView dataset={selectedDataset} />
          )}

          {activeTab === 'correlation' && (
            <CorrelationView dataset={selectedDataset} />
          )}

          {activeTab === 'whatif' && (
            <WhatIfView dataset={selectedDataset} />
          )}

          {activeTab === 'reports' && (
            <ReportGeneratorView periodLabel="Q3 2026" />
          )}

          {activeTab === 'alerts' && (
            <AlertsView
              alertRules={alertRules}
              onAddRule={handleAddAlertRule}
              userRole={userRole}
            />
          )}

          {activeTab === 'team' && (
            <TeamView
              members={teamMembers}
              onAddMember={handleAddMember}
              onUpdateRole={handleUpdateMemberRole}
              currentUserRole={userRole}
            />
          )}
        </main>
      </div>

      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
      />

      <SupabaseConfigModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
      />

      <WidgetModal
        isOpen={isWidgetModalOpen}
        onClose={() => setIsWidgetModalOpen(false)}
        dataset={selectedDataset}
        onAddWidget={handleAddWidget}
      />

      <AiDrawer
        isOpen={isAiDrawerOpen}
        onClose={() => setIsAiDrawerOpen(false)}
        dataset={selectedDataset}
      />
    </div>
  );
}

export default App;
