import React, { useState } from 'react';
import {
  Play,
  Sparkles,
  Code2,
  BarChart3,
  Copy,
  Check,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { Dataset, NLQueryItem } from '../../types/bi';
import { processNaturalLanguageQuery } from '../../utils/aiEngine';
import { executeSqlQuery } from '../../utils/sqlExecutor';

interface NLQueryViewProps {
  dataset: Dataset;
}

export const NLQueryView: React.FC<NLQueryViewProps> = ({ dataset }) => {
  const [queryInput, setQueryInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeQueryResult, setActiveQueryResult] = useState<NLQueryItem | null>(null);
  const [editableSql, setEditableSql] = useState('');
  const [copiedSql, setCopiedSql] = useState(false);
  const [sqlMessage, setSqlMessage] = useState<string | null>(null);
  const [queryOutputRows, setQueryOutputRows] = useState<Record<string, any>[] | null>(null);

  const presetQueries = [
    'Show revenue breakdown by sales region',
    'What is our customer churn and MRR timeline?',
    'Distribution of gross profit across product categories',
    'List top performing products by gross revenue',
  ];

  const handleRunQuery = async (queryTextToRun?: string) => {
    const text = queryTextToRun || queryInput;
    if (!text.trim()) return;

    setIsProcessing(true);
    const result = await processNaturalLanguageQuery(text, dataset);
    setIsProcessing(false);
    setActiveQueryResult(result);
    setEditableSql(result.sqlQuery);
    setQueryOutputRows(null);
    setSqlMessage(null);
  };

  const handleExecuteSql = () => {
    if (!editableSql.trim()) return;
    const res = executeSqlQuery(editableSql, dataset.rows);
    setSqlMessage(res.message);
    if (res.success) {
      setQueryOutputRows(res.resultRows);
    }
  };

  const copySqlToClipboard = () => {
    if (editableSql) {
      navigator.clipboard.writeText(editableSql);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 1500);
    }
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
  const displayRows = queryOutputRows || dataset.rows;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight">Natural Language Query & SQL Generator</h1>
        <p className="text-xs text-slate-400">
          Talk to your business data in plain English — AI automatically writes SQL and renders interactive charts
        </p>
      </div>

      <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
        <div className="relative">
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRunQuery()}
            placeholder="e.g. Show quarterly revenue by region with profit margin analysis..."
            className="w-full bg-slate-900 border border-slate-700/80 rounded-2xl pl-12 pr-32 py-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 shadow-inner"
          />
          <Sparkles className="w-5 h-5 text-blue-400 absolute left-4 top-4 animate-pulse" />
          <button
            onClick={() => handleRunQuery()}
            disabled={isProcessing}
            className="absolute right-2 top-2 bottom-2 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center space-x-2 shadow-lg shadow-blue-600/30 transition-all transform active:scale-95 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isProcessing ? 'Generating...' : 'Execute AI Query'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold text-slate-400 mr-1">Try Preset:</span>
          {presetQueries.map((pq) => (
            <button
              key={pq}
              onClick={() => {
                setQueryInput(pq);
                handleRunQuery(pq);
              }}
              className="text-xs bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-blue-500/40 text-slate-300 px-3 py-1.5 rounded-xl transition-all"
            >
              {pq}
            </button>
          ))}
        </div>
      </div>

      {activeQueryResult && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-3 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Code2 className="w-5 h-5 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white">Interactive SQL Editor</h3>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={copySqlToClipboard}
                    className="flex items-center space-x-1.5 text-xs text-slate-400 hover:text-slate-200 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg"
                  >
                    {copiedSql ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedSql ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    onClick={handleExecuteSql}
                    className="flex items-center space-x-1.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-3 py-1 rounded-lg shadow-sm"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Run SQL</span>
                  </button>
                </div>
              </div>

              <textarea
                value={editableSql}
                onChange={(e) => setEditableSql(e.target.value)}
                rows={5}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-blue-300 leading-relaxed focus:outline-none focus:border-blue-500"
              />

              {sqlMessage && (
                <div className="text-[11px] font-mono text-emerald-400 bg-emerald-950/40 p-2 rounded-lg border border-emerald-500/30">
                  {sqlMessage}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800/80 bg-slate-900/50 rounded-xl p-3 text-xs text-slate-300 flex items-start space-x-2">
              <Zap className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>{activeQueryResult.explanation}</span>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <BarChart3 className="w-5 h-5 text-blue-400" />
                <h3 className="text-sm font-bold text-white">Visual Query Output</h3>
              </div>
              <span className="text-[10px] uppercase font-mono bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-md">
                Chart: {activeQueryResult.chartType}
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {activeQueryResult.chartType === 'pie' ? (
                  <PieChart>
                    <Pie
                      data={displayRows.slice(0, 5)}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey={dataset.id === 'ds-saas' ? 'mrr' : 'revenue'}
                      nameKey={dataset.id === 'ds-saas' ? 'month' : 'region'}
                    >
                      {displayRows.slice(0, 5).map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px' }} />
                  </PieChart>
                ) : (
                  <AreaChart data={displayRows}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px' }} />
                    <Area type="monotone" dataKey={dataset.id === 'ds-saas' ? 'mrr' : 'revenue'} stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
