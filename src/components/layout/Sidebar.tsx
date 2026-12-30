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
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { UserRole } from '../../types/bi';

export type TabType =
  | 'dashboard'
  | 'story'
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

export interface NavItem {
  id: TabType;
  label: string;
  icon: LucideIcon;
  badge?: string | null;
  group: string;
}

/** Single source of truth for navigation (also used by the command palette). */
export function getNavItems(anomalyCount = 0): NavItem[] {
  return [
    { id: 'dashboard', label: 'Dashboard Builder', icon: LayoutDashboard, group: 'Overview' },
    { id: 'story', label: 'Data Story', icon: BookOpen, badge: 'New', group: 'Overview' },
    { id: 'datahub', label: 'Data Sources', icon: Database, badge: '4', group: 'Data' },
    { id: 'dataprep', label: 'Data Cleaning', icon: Wand2, badge: '94%', group: 'Data' },
    { id: 'nlquery', label: 'NL Queries & SQL', icon: Terminal, badge: 'AI', group: 'Data' },
    { id: 'forecasting', label: 'ML Forecasting', icon: TrendingUp, group: 'Intelligence' },
    { id: 'anomalies', label: 'Anomaly Radar', icon: AlertTriangle, badge: anomalyCount > 0 ? String(anomalyCount) : null, group: 'Intelligence' },
    { id: 'correlation', label: 'Correlation Explorer', icon: GitCompareArrows, group: 'Intelligence' },
    { id: 'whatif', label: 'What-If Simulator', icon: SlidersHorizontal, group: 'Intelligence' },
    { id: 'reports', label: 'Report Generator', icon: FileSpreadsheet, badge: 'PDF', group: 'Operations' },
    { id: 'alerts', label: 'Scheduled Alerts', icon: Bell, group: 'Operations' },
    { id: 'team', label: 'Team & RBAC', icon: Users, group: 'Operations' },
  ];
}

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  userRole: UserRole;
  anomalyCount: number;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  userRole,
  anomalyCount,
  collapsed,
  onToggleCollapse,
}) => {
  const items = getNavItems(anomalyCount);
  const groups = Array.from(new Set(items.map((i) => i.group)));

  return (
    <aside
      className={`relative z-10 shrink-0 glass-panel border-r border-slate-800 flex flex-col justify-between py-4 min-h-[calc(100vh-61px)] transition-[width] duration-300 ${
        collapsed ? 'w-[72px] px-2' : 'w-64 px-3'
      }`}
    >
      <div className="space-y-4">
        {groups.map((group) => (
          <div key={group} className="space-y-0.5">
            {collapsed ? (
              <div className="mx-3 my-2 border-t border-slate-800" />
            ) : (
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">{group}</div>
            )}

            {items
              .filter((i) => i.group === group)
              .map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const isAlert = item.id === 'anomalies' && anomalyCount > 0;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={`relative w-full flex items-center ${collapsed ? 'justify-center' : 'justify-between'} px-3 py-2 rounded-xl text-[13px] font-medium transition-all group ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600/20 to-violet-600/10 text-white'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04]'
                    }`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-gradient-to-b from-blue-400 to-violet-400 shadow-[0_0_12px_rgba(96,165,250,0.8)]" />
                    )}
                    <div className="flex items-center space-x-3 min-w-0">
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                          isActive ? 'text-blue-300' : 'text-slate-500 group-hover:text-slate-300'
                        }`}
                      />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </div>

                    {item.badge && !collapsed && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${
                          isAlert
                            ? 'bg-rose-500/20 text-rose-300 animate-pulse'
                            : item.badge === 'New'
                            ? 'bg-violet-500/20 text-violet-300'
                            : 'bg-slate-800/80 text-slate-400'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {collapsed && (item.badge === 'New' || isAlert) && (
                      <span className={`absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full ${isAlert ? 'bg-rose-400' : 'bg-violet-400'}`} />
                    )}
                  </button>
                );
              })}
          </div>
        ))}
      </div>

      <div className="pt-4 border-t border-slate-800/80 space-y-2">
        {!collapsed && (
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-200 capitalize">Role: {userRole}</div>
              <p className="text-[10px] text-slate-500 leading-snug">
                {userRole === 'admin' && 'Full system control & schema edits'}
                {userRole === 'analyst' && 'Data prep, forecasting & queries'}
                {userRole === 'viewer' && 'Read-only dashboards & reports'}
              </p>
            </div>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="w-full flex items-center justify-center space-x-2 py-2 rounded-xl text-xs text-slate-500 hover:text-slate-200 hover:bg-white/[0.04] transition-colors"
          title={collapsed ? 'Expand sidebar ([)' : 'Collapse sidebar ([)'}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          {!collapsed && (
            <>
              <span>Collapse</span>
              <span className="kbd">[</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
