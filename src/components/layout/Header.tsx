import React, { useState } from 'react';
import { 
  Sparkles, 
  Key, 
  Calendar, 
  Database, 
  UserCheck, 
  Bot, 
  ChevronDown
} from 'lucide-react';
import type { UserRole, Dataset } from '../../types/bi';

interface HeaderProps {
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  datasets: Dataset[];
  selectedDatasetId: string;
  setSelectedDatasetId: (id: string) => void;
  onOpenApiKeyModal: () => void;
  onToggleAiDrawer: () => void;
  dateRange: string;
  setDateRange: (range: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  setCurrentRole,
  datasets,
  selectedDatasetId,
  setSelectedDatasetId,
  onOpenApiKeyModal,
  onToggleAiDrawer,
  dateRange,
  setDateRange,
}) => {
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-800 px-6 py-3.5 flex items-center justify-between shadow-lg">
      {/* Brand & Dataset Selector */}
      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Sparkles className="w-5.5 h-5.5 text-white animate-pulse-slow" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-xl tracking-tight text-white">InsightSphere</span>
              <span className="px-2 py-0.5 text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-full">
                AI Enterprise
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">Automated Intelligence & Predictive Analytics</p>
          </div>
        </div>

        {/* Dataset Selector */}
        <div className="hidden md:flex items-center space-x-2 bg-slate-900/80 border border-slate-700/60 rounded-lg px-3 py-1.5 text-sm text-slate-200">
          <Database className="w-4 h-4 text-blue-400" />
          <span className="text-xs text-slate-400">Dataset:</span>
          <select
            value={selectedDatasetId}
            onChange={(e) => setSelectedDatasetId(e.target.value)}
            className="bg-transparent border-none focus:outline-none text-slate-200 text-sm font-medium cursor-pointer"
          >
            {datasets.map((ds) => (
              <option key={ds.id} value={ds.id} className="bg-slate-900 text-slate-200">
                {ds.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Center Date Filter */}
      <div className="hidden lg:flex items-center space-x-3">
        <div className="flex items-center space-x-2 bg-slate-900/80 border border-slate-700/60 rounded-lg px-3 py-1.5">
          <Calendar className="w-4 h-4 text-slate-400" />
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="bg-transparent border-none focus:outline-none text-slate-200 text-xs font-medium cursor-pointer"
          >
            <option value="last_30" className="bg-slate-900">Last 30 Days</option>
            <option value="q3_2026" className="bg-slate-900">Q3 2026 (Current)</option>
            <option value="ytd" className="bg-slate-900">Year-to-Date 2026</option>
            <option value="12_months" className="bg-slate-900">Trailing 12 Months</option>
          </select>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onOpenApiKeyModal}
          className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-slate-300 text-xs font-medium transition-all"
          title="Configure OpenAI / Gemini API Key"
        >
          <Key className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">AI Keys</span>
        </button>

        <button
          onClick={onToggleAiDrawer}
          className="flex items-center space-x-2 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-blue-600/20 transition-all transform active:scale-95"
        >
          <Bot className="w-4 h-4" />
          <span>Ask AI</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setShowRoleDropdown(!showRoleDropdown)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700/60 hover:border-slate-600 text-xs font-medium text-slate-200"
          >
            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="capitalize">{currentRole}</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {showRoleDropdown && (
            <div className="absolute right-0 mt-2 w-44 bg-slate-900 border border-slate-700 rounded-xl shadow-xl py-1 z-50">
              <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Simulate Role
              </div>
              {(['admin', 'analyst', 'viewer'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setCurrentRole(r);
                    setShowRoleDropdown(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs capitalize flex items-center justify-between hover:bg-slate-800 ${
                    currentRole === r ? 'text-blue-400 font-bold bg-blue-500/10' : 'text-slate-300'
                  }`}
                >
                  <span>{r}</span>
                  {currentRole === r && <span className="w-1.5 h-1.5 rounded-full bg-blue-400"></span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
