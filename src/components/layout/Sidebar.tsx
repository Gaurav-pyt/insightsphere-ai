import React from 'react';
import {
  LayoutDashboard,
  Database,
  Wand2,
  Terminal,
  TrendingUp,
  AlertTriangle,
  FileSpreadsheet,
  Bell,
  Users,
  Shield,
  GitCompareArrows,
  SlidersHorizontal,
} from 'lucide-react';
import type { UserRole } from '../../types/bi';

export type TabType = 
  | 'dashboard'
  | 'datahub'
  | 'dataprep'
  | 'nlquery'
  | 'forecasting'
  | 'anomalies'
  | 'correlation'
  | 'whatif'
  | 'reports'
  | 'alerts'
  | 'team';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  userRole: UserRole;
  anomalyCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  userRole,
  anomalyCount,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard Builder', icon: LayoutDashboard, badge: null },
    { id: 'datahub', label: 'Data Sources', icon: Database, badge: '4 Connected' },
    { id: 'dataprep', label: 'Data Cleaning', icon: Wand2, badge: '94% Health' },
    { id: 'nlquery', label: 'NL Queries & SQL', icon: Terminal, badge: 'AI Powered' },
    { id: 'forecasting', label: 'ML Forecasting', icon: TrendingUp, badge: '95% Conf.' },
    { id: 'anomalies', label: 'Anomaly Radar', icon: AlertTriangle, badge: anomalyCount > 0 ? `${anomalyCount} Alert` : null },
    { id: 'correlation', label: 'Correlation Explorer', icon: GitCompareArrows, badge: 'New' },
    { id: 'whatif', label: 'What-If Simulator', icon: SlidersHorizontal, badge: 'New' },
    { id: 'reports', label: 'Report Generator', icon: FileSpreadsheet, badge: 'PDF' },
    { id: 'alerts', label: 'Scheduled Alerts', icon: Bell, badge: null },
    { id: 'team', label: 'Team & RBAC', icon: Users, badge: null },
  ];

  return (
    <aside className="w-64 glass-panel border-r border-slate-800 flex flex-col justify-between p-4 min-h-[calc(100vh-61px)]">
      <div className="space-y-1">
        <div className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Analytics & Intelligence
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as TabType)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all group ${
                isActive
                  ? 'bg-blue-600/15 text-blue-400 border border-blue-500/30 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center space-x-3">
                <Icon
                  className={`w-4.5 h-4.5 transition-colors ${
                    isActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <span>{item.label}</span>
              </div>
              
              {item.badge && (
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    item.id === 'anomalies' && anomalyCount > 0
                      ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                      : isActive
                      ? 'bg-blue-500/20 text-blue-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="pt-4 border-t border-slate-800/80">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-200 capitalize">
              Role: {userRole}
            </div>
            <p className="text-[10px] text-slate-500">
              {userRole === 'admin' && 'Full system control & schema edits'}
              {userRole === 'analyst' && 'Data prep, forecasting & query creation'}
              {userRole === 'viewer' && 'Read-only dashboard & report views'}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};
