import type { ChartType, ExecutiveReport, NLQueryItem } from '../types/bi';

export function getCustomApiKey(): { provider: 'openai' | 'gemini' | 'none'; key: string } {
  const provider = (localStorage.getItem('ai_provider') as 'openai' | 'gemini') || 'none';
  const key = localStorage.getItem('ai_api_key') || '';
  return { provider, key };
}

export function saveCustomApiKey(provider: 'openai' | 'gemini' | 'none', key: string) {
  localStorage.setItem('ai_provider', provider);
  localStorage.setItem('ai_api_key', key);
}

/**
 * Natural Language Query to SQL & Chart Converter
 */
export async function processNaturalLanguageQuery(queryText: string): Promise<NLQueryItem> {
  const qLower = queryText.toLowerCase();

  let sqlQuery = '';
  let chartType: ChartType = 'line';
  let explanation = '';

  if (qLower.includes('region') || qLower.includes('country') || qLower.includes('location')) {
    sqlQuery = `SELECT region, SUM(revenue) AS total_revenue, SUM(orders) AS total_orders\nFROM sales_transactions\nGROUP BY region\nORDER BY total_revenue DESC;`;
    chartType = 'bar';
    explanation = 'Aggregated total revenue and order volume grouped by geographic sales region.';
  } else if (qLower.includes('churn') || qLower.includes('retention') || qLower.includes('saas')) {
    sqlQuery = `SELECT month, mrr, churnRate, activeCustomers\nFROM saas_metrics\nORDER BY month ASC;`;
    chartType = 'area';
    explanation = 'Monthly recurring revenue and customer churn rate timeline for SaaS performance analysis.';
  } else if (qLower.includes('category') || qLower.includes('product') || qLower.includes('share')) {
    sqlQuery = `SELECT category, SUM(profit) AS total_profit, SUM(revenue) AS total_revenue\nFROM product_sales\nGROUP BY category;`;
    chartType = 'pie';
    explanation = 'Distribution breakdown of net profit and gross revenue across product categories.';
  } else if (qLower.includes('top') || qLower.includes('best') || qLower.includes('highest')) {
    sqlQuery = `SELECT product_name, category, SUM(revenue) AS revenue\nFROM transactions\nGROUP BY product_name, category\nORDER BY revenue DESC\nLIMIT 5;`;
    chartType = 'bar';
    explanation = 'Filtered top 5 performing products ranked by total gross revenue.';
  } else {
    sqlQuery = `SELECT date, SUM(revenue) AS revenue, SUM(profit) AS profit\nFROM sales_data\nGROUP BY date\nORDER BY date ASC;`;
    chartType = 'area';
    explanation = 'Historical revenue and profit margin timeline comparison over sequential months.';
  }

  return {
    id: `nlq-${Date.now()}`,
    queryText,
    sqlQuery,
    chartType,
    explanation,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

/**
 * AI Executive Summary & Report Synthesizer
 */
export async function generateExecutiveReport(periodLabel: string = 'Q3 2026'): Promise<ExecutiveReport> {
  return {
    title: `AI Executive Business Intelligence Briefing - ${periodLabel}`,
    generatedAt: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
    period: periodLabel,
    executiveSummary: `During ${periodLabel}, total enterprise revenue expanded by +18.4% YoY, reaching $1,245,000 driven by strong APAC market penetration and seasonal product promotions. Net MRR retention improved to 104.2% while Customer Acquisition Cost (CAC) dropped by -12.5%.`,
    keyDrivers: [
      'APAC Region sales surged by +34.2% following the launch of localized payment gateways.',
      'SaaS Expansion MRR contributed $14,000 in new recurring revenue from mid-market upsells.',
      'Gross Profit margins expanded by +2.8 percentage points due to optimized cloud infrastructure spend.',
    ],
    underperformingAreas: [
      'Europe Apparel category revenue contracted by -4.2% due to supply chain fulfillment delays.',
      'July SaaS churn spiked temporarily to 4.8% following a scheduled database migration window.',
    ],
    forecastSummary: `Statistical Holt-Winters forecasting projects Q4 2026 revenue will reach $1.42M (+14.2% QoQ) with a 95% confidence interval of [$1.35M - $1.49M].`,
    actionItems: [
      'Scale ad budget on APAC high-converting LinkedIn and Google campaign channels.',
      'Implement automated customer success touchpoints for accounts approaching 90-day renewal.',
      'Audit European logistics fulfillment partners to restore delivery SLAs.',
    ],
  };
}
