import { useState } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import type { TabType } from './components/layout/Sidebar';
import { DashboardView } from './components/dashboard/DashboardView';
import { DataHubView } from './components/datahub/DataHubView';
import { DataPrepView } from './components/dataprep/DataPrepView';
import { NLQueryView } from './components/nlquery/NLQueryView';
import { ForecastingView } from './components/forecasting/ForecastingView';
import { AnomaliesView } from './components/anomalies/AnomaliesView';
import { ReportGeneratorView } from './components/reports/ReportGeneratorView';
import { AlertsView } from './components/alerts/AlertsView';
import { TeamView } from './components/team/TeamView';
import { ApiKeyModal } from './components/modals/ApiKeyModal';
import { WidgetModal } from './components/modals/WidgetModal';
import { AiDrawer } from './components/ai/AiDrawer';

import {
  initialDataSources,
  sampleDatasets,
  sampleTeamMembers,
  initialAlertRules,
} from './data/sampleDatasets';
import type { Dataset, DashboardWidget, UserRole, UserMember, AlertRule, DataSource } from './types/bi';

export function App() {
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
  const [isWidgetModalOpen, setIsWidgetModalOpen] = useState(false);
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState(false);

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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-500 selection:text-white">
      <Header
        currentRole={userRole}
        setCurrentRole={setUserRole}
        datasets={datasets}
        selectedDatasetId={selectedDatasetId}
        setSelectedDatasetId={setSelectedDatasetId}
        onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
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
