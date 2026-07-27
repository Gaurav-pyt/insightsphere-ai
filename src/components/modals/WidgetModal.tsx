import React, { useState } from 'react';
import { X, Plus, BarChart3, AreaChart, LineChart, PieChart, Sparkles } from 'lucide-react';
import type { ChartType, DashboardWidget, Dataset } from '../../types/bi';

interface WidgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  dataset: Dataset;
  onAddWidget: (widget: DashboardWidget) => void;
}

export const WidgetModal: React.FC<WidgetModalProps> = ({
  isOpen,
  onClose,
  dataset,
  onAddWidget,
}) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ChartType>('area');
  const [yAxisKey, setYAxisKey] = useState(dataset.columns.find(c => c.type === 'number')?.name || 'revenue');
  const [xAxisKey, setXAxisKey] = useState(dataset.columns.find(c => c.type === 'date' || c.type === 'string')?.name || 'date');
  const [gridSpan, setGridSpan] = useState<number>(1);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newWidget: DashboardWidget = {
      id: `w-${Date.now()}`,
      title: title || `${yAxisKey.toUpperCase()} Analysis`,
      type,
      datasetId: dataset.id,
      xAxisKey,
      yAxisKeys: [yAxisKey],
      color: type === 'area' ? '#3b82f6' : type === 'bar' ? '#10b981' : '#f59e0b',
      gridSpan,
    };
    onAddWidget(newWidget);
    onClose();
  };

  const chartOptions: { type: ChartType; label: string; icon: any }[] = [
    { type: 'area', label: 'Area Chart', icon: AreaChart },
    { type: 'bar', label: 'Bar Chart', icon: BarChart3 },
    { type: 'line', label: 'Line Chart', icon: LineChart },
    { type: 'pie', label: 'Pie Chart', icon: PieChart },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg glass-panel border border-slate-700/80 rounded-2xl shadow-2xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Add Custom Dashboard Widget</h3>
            <p className="text-xs text-slate-400">Configure visual visualization for {dataset.name}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Widget Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Q3 Regional Revenue Comparison"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">Visualization Type</label>
            <div className="grid grid-cols-4 gap-2">
              {chartOptions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setType(item.type)}
                    className={`flex flex-col items-center justify-center p-3 rounded-xl border text-xs font-medium transition-all ${
                      type === item.type
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-md'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="w-5 h-5 mb-1 text-blue-400" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Metric (Y-Axis)</label>
              <select
                value={yAxisKey}
                onChange={(e) => setYAxisKey(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              >
                {dataset.columns
                  .filter((c) => c.type === 'number')
                  .map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Dimension (X-Axis)</label>
              <select
                value={xAxisKey}
                onChange={(e) => setXAxisKey(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              >
                {dataset.columns.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.type})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Layout Width</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { span: 1, label: '1 Column (Standard)' },
                { span: 2, label: '2 Columns (Wide)' },
                { span: 3, label: '3 Columns (Full)' },
              ].map((s) => (
                <button
                  key={s.span}
                  type="button"
                  onClick={() => setGridSpan(s.span)}
                  className={`py-2 px-2 rounded-xl text-[11px] font-semibold border transition-all ${
                    gridSpan === s.span
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center space-x-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Add Widget</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
