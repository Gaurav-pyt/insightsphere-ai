export type UserRole = 'admin' | 'analyst' | 'viewer';

export interface UserMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  department: string;
  status: 'active' | 'pending' | 'inactive';
  lastActive: string;
}

export type DataSourceType = 'csv' | 'postgres' | 'mysql' | 'salesforce' | 'shopify' | 'rest_api';

export interface DataSource {
  id: string;
  name: string;
  type: DataSourceType;
  iconName: string;
  status: 'connected' | 'syncing' | 'error' | 'disconnected';
  lastSync: string;
  rowCount: number;
  dataSize: string;
}

export interface ColumnSchema {
  name: string;
  type: 'string' | 'number' | 'date' | 'boolean';
  missingCount: number;
  uniqueCount: number;
  sampleValue: string | number;
}

export interface Dataset {
  id: string;
  name: string;
  description: string;
  sourceType: DataSourceType;
  columns: ColumnSchema[];
  rows: Record<string, any>[];
  createdAt: string;
  updatedAt: string;
  healthScore: number;
}

export type ChartType = 'line' | 'area' | 'bar' | 'pie' | 'scatter' | 'kpi' | 'gauge';

export interface DashboardWidget {
  id: string;
  title: string;
  description?: string;
  type: ChartType;
  datasetId: string;
  xAxisKey?: string;
  yAxisKeys?: string[];
  aggregateFunc?: 'sum' | 'avg' | 'count' | 'max' | 'min';
  color?: string;
  gridSpan: number; // 1 to 3 cols
  kpiValue?: string | number;
  kpiChange?: number;
  kpiTrend?: 'up' | 'down' | 'neutral';
  targetValue?: number;
}

export interface ForecastPoint {
  date: string;
  actual?: number;
  forecast: number;
  lowerBound: number;
  upperBound: number;
}

export interface ForecastResult {
  metricName: string;
  points: ForecastPoint[];
  growthRate: number;
  confidenceScore: number;
  modelUsed: string;
  summary: string;
}

export interface AnomalyItem {
  id: string;
  metric: string;
  date: string;
  actualValue: number;
  expectedValue: number;
  deviationPercentage: number;
  severity: 'high' | 'medium' | 'low';
  possibleCause: string;
  recommendedAction: string;
  status: 'active' | 'investigating' | 'resolved';
}

export interface NLQueryItem {
  id: string;
  queryText: string;
  sqlQuery: string;
  chartType: ChartType;
  explanation: string;
  timestamp: string;
  isFavorite?: boolean;
}

export interface AlertRule {
  id: string;
  name: string;
  metric: string;
  condition: 'greater_than' | 'less_than' | 'equals';
  threshold: number;
  status: 'active' | 'paused' | 'triggered';
  channel: 'email' | 'slack' | 'webhook';
  lastTriggered?: string;
}

export interface ExecutiveReport {
  title: string;
  generatedAt: string;
  period: string;
  executiveSummary: string;
  keyDrivers: string[];
  underperformingAreas: string[];
  forecastSummary: string;
  actionItems: string[];
}
