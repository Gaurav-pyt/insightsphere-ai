import React, { useState } from 'react';
import {
  Database,
  UploadCloud,
  FileSpreadsheet,
  Cloud,
  ShoppingBag,
  Sparkles,
  Plus,
  RefreshCw,
  CheckCircle2,
  X,
} from 'lucide-react';
import Papa from 'papaparse';
import type { Dataset, DataSource, DataSourceType, UserRole } from '../../types/bi';

interface DataHubViewProps {
  dataSources: DataSource[];
  onAddDataSource: (ds: DataSource) => void;
  datasets: Dataset[];
  selectedDataset: Dataset;
  onSelectDataset: (id: string) => void;
  onAddDataset: (dataset: Dataset) => void;
  userRole: UserRole;
}

export const DataHubView: React.FC<DataHubViewProps> = ({
  dataSources,
  onAddDataSource,
  datasets,
  selectedDataset,
  onSelectDataset,
  onAddDataset,
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [sourceName, setSourceName] = useState('');
  const [sourceType, setSourceType] = useState<DataSourceType>('postgres');
  const [connectionString, setConnectionString] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);

  const handleFileUpload = (file: File) => {
    if (!file) return;
    setIsUploading(true);

    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        setIsUploading(false);
        const rows = results.data as Record<string, any>[];
        if (rows.length === 0) return;

        const firstRow = rows[0];
        const columns = Object.keys(firstRow).map((key) => {
          const val = firstRow[key];
          let type: 'string' | 'number' | 'date' | 'boolean' = 'string';
          if (typeof val === 'number') type = 'number';
          else if (typeof val === 'boolean') type = 'boolean';
          else if (val && !isNaN(Date.parse(String(val)))) type = 'date';

          const missingCount = rows.filter((r) => r[key] === null || r[key] === undefined || r[key] === '').length;
          const uniqueValues = new Set(rows.map((r) => r[key]));

          return {
            name: key,
            type,
            missingCount,
            uniqueCount: uniqueValues.size,
            sampleValue: val ?? 'N/A',
          };
        });

        const newDs: Dataset = {
          id: `ds-custom-${Date.now()}`,
          name: file.name.replace('.csv', ''),
          description: `Uploaded CSV file with ${rows.length} rows and ${columns.length} columns.`,
          sourceType: 'csv',
          columns,
          rows,
          createdAt: new Date().toISOString().split('T')[0],
          updatedAt: new Date().toISOString().split('T')[0],
          healthScore: Math.min(100, Math.max(70, Math.round(95 - (columns.reduce((a, c) => a + c.missingCount, 0) / (rows.length || 1)) * 20))),
        };

        onAddDataset(newDs);
        onSelectDataset(newDs.id);
      },
      error: (err) => {
        setIsUploading(false);
        alert('Failed to parse CSV file: ' + err.message);
      },
    });
  };

  const handleConnectNewSource = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSyncing(true);

    setTimeout(() => {
      setIsSyncing(false);
      const newSource: DataSource = {
        id: `ds-src-${Date.now()}`,
        name: sourceName || `${sourceType.toUpperCase()} Production Cluster`,
        type: sourceType,
        iconName: 'Database',
        status: 'connected',
        lastSync: 'Just now',
        rowCount: Math.floor(Math.random() * 50000) + 10000,
        dataSize: '14.8 MB',
      };
      onAddDataSource(newSource);
      setShowConnectModal(false);
      setSourceName('');
      setConnectionString('');
    }, 1200);
  };

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'postgres':
      case 'mysql':
        return <Database className="w-5 h-5 text-blue-400" />;
      case 'salesforce':
      case 'rest_api':
        return <Cloud className="w-5 h-5 text-sky-400" />;
      case 'shopify':
        return <ShoppingBag className="w-5 h-5 text-emerald-400" />;
      default:
        return <FileSpreadsheet className="w-5 h-5 text-amber-400" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Data Source Integration Hub</h1>
          <p className="text-xs text-slate-400">
            Connect databases, SaaS tools, REST APIs, or upload custom CSV files
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-xs bg-slate-900 border border-slate-700/80 px-3 py-1.5 rounded-xl text-slate-300 font-medium">
            Active Datasets: {datasets.length}
          </span>
          <button
            onClick={() => setShowConnectModal(true)}
            className="flex items-center space-x-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Connect Data Source</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {dataSources.map((ds) => (
          <div key={ds.id} className="glass-panel glass-panel-hover rounded-2xl p-4 space-y-3 relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  {getSourceIcon(ds.type)}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white truncate max-w-[130px]">{ds.name}</h4>
                  <span className="text-[10px] text-slate-400 capitalize">{ds.type}</span>
                </div>
              </div>
              <span className="flex items-center space-x-1 text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span>Active</span>
              </span>
            </div>

            <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
              <span>{ds.rowCount.toLocaleString()} rows</span>
              <span>{ds.dataSize}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 glass-panel rounded-2xl p-5 border border-slate-800 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center space-x-2">
              <UploadCloud className="w-5 h-5 text-blue-400" />
              <span>CSV Data Importer</span>
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Upload spreadsheets to automatically build analytics models and AI insights
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFileUpload(e.dataTransfer.files[0]);
              }
            }}
            className={`border-2 border-dashed rounded-2xl p-6 text-center flex flex-col items-center justify-center transition-all cursor-pointer ${
              dragOver
                ? 'border-blue-500 bg-blue-500/10'
                : 'border-slate-800 hover:border-slate-700 bg-slate-900/40'
            }`}
          >
            <input
              type="file"
              accept=".csv"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
              className="hidden"
              id="csv-upload-input"
            />
            <label htmlFor="csv-upload-input" className="cursor-pointer flex flex-col items-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mb-3">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold text-slate-200">
                {isUploading ? 'Parsing CSV File...' : 'Drop CSV file here or click to browse'}
              </span>
              <span className="text-[10px] text-slate-400 mt-1">Supports UTF-8 CSV up to 50MB</span>
            </label>
          </div>

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-400 flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-blue-400 shrink-0" />
            <span>AI automatically detects column schemas, numerical metrics, and dates.</span>
          </div>
        </div>

        <div className="lg:col-span-2 glass-panel rounded-2xl p-5 border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-white">{selectedDataset.name}</h3>
                <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2 py-0.5 rounded-md font-mono">
                  {selectedDataset.rows.length} rows
                </span>
              </div>
              <p className="text-xs text-slate-400">{selectedDataset.description}</p>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs font-semibold text-slate-400">Health Score:</span>
              <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-1 rounded-lg">
                {selectedDataset.healthScore}%
              </span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                  <th className="p-3">Column Name</th>
                  <th className="p-3">Data Type</th>
                  <th className="p-3">Unique Values</th>
                  <th className="p-3">Missing Values</th>
                  <th className="p-3">Sample Data</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs">
                {selectedDataset.columns.map((col) => (
                  <tr key={col.name} className="hover:bg-slate-900/40">
                    <td className="p-3 font-semibold text-slate-200">{col.name}</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-[10px] font-mono text-blue-400 uppercase">
                        {col.type}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300">{col.uniqueCount}</td>
                    <td className="p-3">
                      <span className={col.missingCount > 0 ? 'text-amber-400 font-semibold' : 'text-slate-400'}>
                        {col.missingCount}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-slate-400 truncate max-w-[150px]">
                      {String(col.sampleValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showConnectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md glass-panel border border-slate-700/80 rounded-2xl shadow-2xl p-6 relative">
            <button
              onClick={() => setShowConnectModal(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">Connect New Data Source</h3>
            <p className="text-xs text-slate-400 mb-4">Integrate SQL databases, CRMs, or REST API endpoints</p>

            <form onSubmit={handleConnectNewSource} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Source Name</label>
                <input
                  type="text"
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="e.g. AWS Postgres Analytics DB"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Database / Service Type</label>
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value as any)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500 font-medium"
                >
                  <option value="postgres">PostgreSQL Database</option>
                  <option value="mysql">MySQL Cluster</option>
                  <option value="salesforce">Salesforce CRM</option>
                  <option value="shopify">Shopify Storefront API</option>
                  <option value="rest_api">Custom REST API JSON Endpoint</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Connection String / API URL</label>
                <input
                  type="text"
                  value={connectionString}
                  onChange={(e) => setConnectionString(e.target.value)}
                  placeholder="postgresql://user:pass@db.internal:5432/analytics"
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConnectModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSyncing}
                  className="flex items-center space-x-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all"
                >
                  {isSyncing ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Verifying & Syncing...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Connect Source</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
