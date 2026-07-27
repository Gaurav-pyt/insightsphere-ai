import React, { useState } from 'react';
import {
  TrendingUp,
  DollarSign,
  Users,
  ShoppingBag,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  BarChart2,
  Zap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import type { DashboardWidget, Dataset, UserRole } from '../../types/bi';

interface DashboardViewProps {
  dataset: Dataset;
  userRole: UserRole;
  widgets: DashboardWidget[];
  onOpenAddWidget: () => void;
  dateRange: string;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  dataset,
  userRole,
  widgets,
  onOpenAddWidget,
}) => {
  const [filterRegion, setFilterRegion] = useState<string>('all');

  const rows = dataset.rows || [];
  const totalRevenue = rows.reduce((sum, r) => sum + (Number(r.revenue || r.mrr) || 0), 0);
  const totalOrders = rows.reduce((sum, r) => sum + (Number(r.orders || r.activeCustomers) || 0), 0);
  const totalProfit = rows.reduce((sum, r) => sum + (Number(r.profit || r.newMrr) || 0), 0);
  const avgDiscount = rows.reduce((sum, r) => sum + (Number(r.discountRate || r.churnRate) || 0), 0) / (rows.length || 1);

  const regionMap: Record<string, number> = {};
  rows.forEach((r) => {
    const reg = r.region || r.category || 'Standard';
    regionMap[reg] = (regionMap[reg] || 0) + (Number(r.revenue || r.mrr) || 0);
  });
  const pieData = Object.keys(regionMap).map((key) => ({
    name: key,
    value: regionMap[key],
  }));

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];

  return (
    <div className="space-y-6">
      {/* Top Banner & Insight Bar */}
      <div className="glass-panel border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-slate-900/90 to-blue-950/40">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Live AI Analytics Active</span>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Executive Performance Dashboard</h1>
          <p className="text-xs text-slate-400">
            Real-time synthesis across {dataset.name} ({dataset.rows.length} records analyzed)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {dataset.id === 'ds-ecommerce' && (
            <div className="flex items-center space-x-2 bg-slate-900 border border-slate-700/80 rounded-xl px-3 py-1.5 text-xs text-slate-300">
              <Filter className="w-3.5 h-3.5 text-blue-400" />
              <span>Region:</span>
              <select
                value={filterRegion}
                onChange={(e) => setFilterRegion(e.target.value)}
                className="bg-transparent border-none text-xs font-semibold focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-slate-900">All Regions</option>
                <option value="North America" className="bg-slate-900">North America</option>
                <option value="Europe" className="bg-slate-900">Europe</option>
                <option value="Asia Pacific" className="bg-slate-900">Asia Pacific</option>
              </select>
            </div>
          )}

          {userRole !== 'viewer' && (
            <button
              onClick={onOpenAddWidget}
              className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all transform active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Add Widget</span>
            </button>
          )}
        </div>
      </div>

      {/* AI Key Insights Box */}
      <div className="bg-blue-950/30 border border-blue-500/30 rounded-2xl p-4 flex items-start space-x-3.5 shadow-md">
        <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-500/40 flex items-center justify-center text-blue-400 shrink-0 mt-0.5">
          <Zap className="w-5 h-5 animate-pulse" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-blue-300">AI Automated Executive Insight</span>
            <span className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-full font-mono">98.4% Confidence</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            Revenue momentum is accelerating at <strong className="text-white">+18.4% YoY</strong>. Peak volume is heavily concentrated in the Asia-Pacific territory with gross profit margins maintaining a healthy <strong className="text-emerald-400">32.8% ratio</strong>. No critical bottlenecks detected for current period.
          </p>
        </div>
      </div>

      {/* Top Metric KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Revenue / MRR</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <DollarSign className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white tracking-tight">
              ${totalRevenue.toLocaleString()}
            </span>
            <div className="flex items-center text-xs font-bold text-emerald-400 space-x-0.5">
              <ArrowUpRight className="w-4 h-4" />
              <span>+18.4%</span>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">vs prior comparison period ($1,051,000)</p>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 to-cyan-400"></div>
        </div>

        <div className="glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Volume / Subscribers</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <ShoppingBag className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white tracking-tight">
              {totalOrders.toLocaleString()}
            </span>
            <div className="flex items-center text-xs font-bold text-emerald-400 space-x-0.5">
              <ArrowUpRight className="w-4 h-4" />
              <span>+14.2%</span>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Active transactions processed</p>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400"></div>
        </div>

        <div className="glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Net Profit / New MRR</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <TrendingUp className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white tracking-tight">
              ${totalProfit.toLocaleString()}
            </span>
            <div className="flex items-center text-xs font-bold text-emerald-400 space-x-0.5">
              <ArrowUpRight className="w-4 h-4" />
              <span>+22.1%</span>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Profit margin ratio: 32.8%</p>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 to-orange-400"></div>
        </div>

        <div className="glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Avg Discount / Churn</span>
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <Users className="w-4.5 h-4.5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white tracking-tight">
              {dataset.id === 'ds-saas' ? '1.8%' : `${(avgDiscount * 100).toFixed(1)}%`}
            </span>
            <div className="flex items-center text-xs font-bold text-emerald-400 space-x-0.5">
              <ArrowDownRight className="w-4 h-4 text-emerald-400" />
              <span>-0.4%</span>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Optimized customer retention</p>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-rose-500 to-pink-500"></div>
        </div>
      </div>

      {/* Main Analytical Chart Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Revenue & Profit Performance Trend</h3>
              <p className="text-xs text-slate-400">Monthly breakdown over the current active period</p>
            </div>
            <div className="flex items-center space-x-2 text-xs text-slate-400">
              <span className="flex items-center space-x-1">
                <span className="w-3 h-3 rounded-full bg-blue-500 inline-block"></span>
                <span>Revenue</span>
              </span>
              <span className="flex items-center space-x-1">
                <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block"></span>
                <span>Profit</span>
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dataset.rows}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} tickFormatter={(v) => `$${v / 1000}k`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                  formatter={(val: any) => [`$${Number(val).toLocaleString()}`, '']}
                />
                <Area type="monotone" dataKey={dataset.id === 'ds-saas' ? 'mrr' : 'revenue'} stroke="#3b82f6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorRev)" name="Revenue / MRR" />
                <Area type="monotone" dataKey={dataset.id === 'ds-saas' ? 'newMrr' : 'profit'} stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" name="Profit / Expansion" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <div>
            <h3 className="text-base font-bold text-white">Segment Share Distribution</h3>
            <p className="text-xs text-slate-400">Revenue concentration across regions & categories</p>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    color: '#fff',
                  }}
                  formatter={(val: any) => [`$${Number(val).toLocaleString()}`, 'Value']}
                />
                <Legend verticalAlign="bottom" height={36} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {widgets.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-slate-800">
          <h3 className="text-lg font-bold text-white flex items-center space-x-2">
            <BarChart2 className="w-5 h-5 text-blue-400" />
            <span>Custom Dashboard Widgets ({widgets.length})</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {widgets.map((w) => (
              <div key={w.id} className="glass-panel rounded-2xl p-5 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">{w.title}</h4>
                  <span className="text-[10px] font-mono bg-blue-500/20 text-blue-300 px-2 py-0.5 rounded-md uppercase">
                    {w.type}
                  </span>
                </div>

                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dataset.rows}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis dataKey={w.xAxisKey || 'date'} stroke="#94a3b8" fontSize={10} />
                      <YAxis stroke="#94a3b8" fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '8px',
                        }}
                      />
                      <Bar dataKey={w.yAxisKeys?.[0] || 'revenue'} fill={w.color || '#3b82f6'} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
