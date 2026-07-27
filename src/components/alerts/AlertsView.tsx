import React, { useState } from 'react';
import {
  Plus,
  Mail,
  MessageSquare,
  Webhook,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import type { AlertRule, UserRole } from '../../types/bi';

interface AlertsViewProps {
  alertRules: AlertRule[];
  onAddRule: (rule: AlertRule) => void;
  userRole: UserRole;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  alertRules,
  onAddRule,
  userRole,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [ruleName, setRuleName] = useState('');
  const [metric, setMetric] = useState('churnRate');
  const [condition, setCondition] = useState<'greater_than' | 'less_than'>('greater_than');
  const [threshold, setThreshold] = useState<number>(3.5);
  const [channel, setChannel] = useState<'email' | 'slack' | 'webhook'>('slack');
  const [triggeredToast, setTriggeredToast] = useState<string | null>(null);

  const handleCreateRule = (e: React.FormEvent) => {
    e.preventDefault();
    const newRule: AlertRule = {
      id: `alert-${Date.now()}`,
      name: ruleName || `${metric} Alert Rule`,
      metric,
      condition,
      threshold,
      status: 'active',
      channel,
      lastTriggered: 'Never',
    };
    onAddRule(newRule);
    setShowAddModal(false);
    setRuleName('');
  };

  const handleTestTrigger = (rule: AlertRule) => {
    setTriggeredToast(`Alert "${rule.name}" triggered! Payload dispatched to ${rule.channel.toUpperCase()}.`);
    setTimeout(() => {
      setTriggeredToast(null);
    }, 3500);
  };

  return (
    <div className="space-y-6 relative">
      {/* Trigger Notification Banner */}
      {triggeredToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-emerald-500/50 rounded-2xl p-4 shadow-2xl flex items-center space-x-3 text-xs text-emerald-300 animate-bounce">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{triggeredToast}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Scheduled Reports & Threshold Alerts</h1>
          <p className="text-xs text-slate-400">
            Set up real-time metric breach triggers via Slack, Email, or Webhooks & schedule recurring reports
          </p>
        </div>

        {userRole !== 'viewer' && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Create Alert Trigger</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {alertRules.map((rule) => (
          <div key={rule.id} className="glass-panel glass-panel-hover rounded-2xl p-5 border border-slate-800 space-y-4 relative flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400">
                    {rule.channel === 'slack' && <MessageSquare className="w-4 h-4 text-emerald-400" />}
                    {rule.channel === 'email' && <Mail className="w-4 h-4 text-blue-400" />}
                    {rule.channel === 'webhook' && <Webhook className="w-4 h-4 text-amber-400" />}
                  </div>
                  <h4 className="text-xs font-bold text-white truncate max-w-[140px]">{rule.name}</h4>
                </div>

                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  {rule.status}
                </span>
              </div>

              <div className="bg-slate-900/80 rounded-xl p-3 border border-slate-800 text-xs space-y-1 font-mono text-slate-300">
                <div>Metric: <span className="text-white font-bold">{rule.metric}</span></div>
                <div>Trigger Condition: <span className="text-amber-400">{rule.condition.replace('_', ' ')} {rule.threshold}</span></div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Channel: <strong className="capitalize text-slate-200">{rule.channel}</strong></span>
              <button
                onClick={() => handleTestTrigger(rule)}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/40 text-blue-300 border border-blue-500/30 font-bold transition-all"
              >
                <Zap className="w-3 h-3 text-amber-400" />
                <span>Test Trigger</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md glass-panel border border-slate-700/80 rounded-2xl shadow-2xl p-6">
            <h3 className="text-base font-bold text-white mb-4">Create Threshold Alert Rule</h3>
            <form onSubmit={handleCreateRule} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Rule Name</label>
                <input
                  type="text"
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  placeholder="e.g. Churn Rate Breach Alert"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Metric</label>
                  <select
                    value={metric}
                    onChange={(e) => setMetric(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="churnRate">Churn Rate (%)</option>
                    <option value="revenue">Revenue ($)</option>
                    <option value="cac">CAC ($)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Condition</label>
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value as any)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                  >
                    <option value="greater_than">Greater than (&gt;)</option>
                    <option value="less_than">Less than (&lt;)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Threshold</label>
                <input
                  type="number"
                  step="0.1"
                  value={threshold}
                  onChange={(e) => setThreshold(parseFloat(e.target.value))}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Notification Channel</label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="slack">Slack Webhook (#alerts)</option>
                  <option value="email">Executive Email Digest</option>
                  <option value="webhook">Custom HTTP Endpoint</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                >
                  Save Trigger
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
