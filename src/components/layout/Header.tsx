import React, { useState } from 'react';
import { 
  Sparkles, 
  Key, 
  Calendar, 
  Database, 
  UserCheck, 
  Bot, 
  ChevronDown,
  LogOut,
  SlidersHorizontal,
  Search,
} from 'lucide-react';
import type { UserRole, Dataset } from '../../types/bi';
import { useAuth } from '../../context/AuthContext';

interface HeaderProps {
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  datasets: Dataset[];
  selectedDatasetId: string;
  setSelectedDatasetId: (id: string) => void;
  onOpenApiKeyModal: () => void;
  onOpenSupabaseModal: () => void;
  onToggleAiDrawer: () => void;
  onOpenCommandPalette: () => void;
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
  onOpenSupabaseModal,
  onToggleAiDrawer,
  onOpenCommandPalette,
  dateRange,
  setDateRange,
}) => {
  const [showRoleDropdown, setShowRoleDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const { user, signOut, isConfigured } = useAuth();

  return (
    <header className="sticky top-0 z-40 w-full glass-panel !bg-slate-950/70 backdrop-blur-xl border-b border-slate-800 px-6 py-3 flex items-center justify-between shadow-lg">
      {/* Brand & Dataset Selector */}
      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-blue-500/25">
            <Sparkles className="w-5.5 h-5.5 text-white animate-pulse-slow" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-xl tracking-tight shine-text">InsightSphere</span>
              <span className="px-2 py-0.5 text-xs font-bold bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded-full">
                AI Enterprise
              </span>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">Automated Intelligence &amp; Predictive Analytics</p>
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

      {/* Center: command palette trigger + date filter */}
      <div className="hidden lg:flex items-center space-x-3">
        <button
          onClick={onOpenCommandPalette}
          className="flex items-center space-x-2 w-56 bg-slate-900/80 border border-slate-700/60 hover:border-blue-500/50 rounded-lg px-3 py-1.5 text-xs text-slate-500 transition-colors"
          title="Search everything (Ctrl+K)"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="flex-1 text-left">Search or jump to…</span>
          <span className="kbd">Ctrl K</span>
        </button>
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
          onClick={onOpenSupabaseModal}
          className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-all ${
            isConfigured
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
          }`}
          title="Supabase Backend Status & Configuration"
        >
          <span className={`w-2 h-2 rounded-full ${isConfigured ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          <span className="hidden sm:inline">{isConfigured ? 'Supabase' : 'Demo Mode'}</span>
        </button>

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

        {/* Role selector dropdown */}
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

        {/* User Profile & Sign Out Dropdown */}
        {user && (
          <div className="relative">
            <button
              onClick={() => setShowUserDropdown(!showUserDropdown)}
              className="flex items-center space-x-2 pl-2 pr-3 py-1 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 transition-all"
            >
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="w-7 h-7 rounded-lg bg-blue-600/30 border border-blue-500/30 object-cover"
              />
              <span className="text-xs font-semibold text-slate-200 max-w-[100px] truncate hidden md:inline">
                {user.fullName}
              </span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {showUserDropdown && (
              <div className="absolute right-0 mt-2 w-56 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl py-2 z-50">
                <div className="px-4 py-2.5 border-b border-slate-800">
                  <p className="text-xs font-bold text-white truncate">{user.fullName}</p>
                  <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  <div className="mt-1.5 flex items-center space-x-1.5">
                    <span className="px-2 py-0.5 text-[10px] font-bold bg-blue-500/20 text-blue-400 rounded-full capitalize">
                      {user.role}
                    </span>
                    {user.isDemo ? (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-400 rounded-full">
                        Demo Account
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-500/20 text-emerald-400 rounded-full">
                        Supabase User
                      </span>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    onOpenSupabaseModal();
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-slate-300 hover:bg-slate-800 flex items-center space-x-2 transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4 text-blue-400" />
                  <span>Supabase Settings</span>
                </button>

                <div className="border-t border-slate-800 my-1" />

                <button
                  onClick={() => {
                    setShowUserDropdown(false);
                    signOut();
                  }}
                  className="w-full text-left px-4 py-2 text-xs text-red-400 hover:bg-red-500/10 flex items-center space-x-2 transition-colors font-medium"
                >
                  <LogOut className="w-4 h-4 text-red-400" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
