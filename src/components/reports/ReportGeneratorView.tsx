import React, { useState } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Sparkles,
  CheckCircle2,
  Copy,
  Check,
} from 'lucide-react';
import type { ExecutiveReport } from '../../types/bi';
import { generateExecutiveReport } from '../../utils/aiEngine';

interface ReportGeneratorViewProps {
  periodLabel: string;
}

export const ReportGeneratorView: React.FC<ReportGeneratorViewProps> = ({ periodLabel }) => {
  const [report, setReport] = useState<ExecutiveReport | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    const res = await generateExecutiveReport(periodLabel);
    setReport(res);
    setIsGenerating(false);
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const copyReportText = () => {
    if (report) {
      const formatted = `${report.title}\nDate: ${report.generatedAt}\n\nEXECUTIVE SUMMARY:\n${report.executiveSummary}\n\nKEY DRIVERS:\n${report.keyDrivers.map(d => `- ${d}`).join('\n')}\n\nSTRATEGIC ACTION ITEMS:\n${report.actionItems.map(a => `- ${a}`).join('\n')}`;
      navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">AI Executive Report Generator</h1>
          <p className="text-xs text-slate-400">
            Synthesize enterprise operational data into executive briefings ready for C-suite review & PDF export
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="flex items-center space-x-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all transform active:scale-95 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 animate-spin-slow" />
            <span>{isGenerating ? 'Synthesizing AI Report...' : 'Generate New Briefing'}</span>
          </button>
        </div>
      </div>

      {!report ? (
        <div className="glass-panel rounded-2xl p-12 text-center border border-slate-800 space-y-4 max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center text-blue-400 mx-auto">
            <FileSpreadsheet className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-bold text-white">Generate Executive Performance Briefing</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Click the button above to auto-generate a structured C-suite briefing containing key drivers, variance analysis, predictive forecasts, and strategic action recommendations.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="glass-panel rounded-2xl p-4 border border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">Report Status: Ready for Distribution</span>

            <div className="flex items-center space-x-3">
              <button
                onClick={copyReportText}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 text-xs font-medium hover:text-white"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>

              <button
                onClick={handlePrintPdf}
                className="flex items-center space-x-1.5 px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/20"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Download PDF</span>
              </button>
            </div>
          </div>

          <div id="printable-executive-report" className="bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-6 text-slate-100 shadow-2xl">
            <div className="border-b border-slate-800 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 border border-blue-500/30 px-2.5 py-0.5 rounded-md">
                  Confidential - C-Suite Executive Briefing
                </span>
                <h2 className="text-2xl font-black text-white mt-2">{report.title}</h2>
                <p className="text-xs text-slate-400">Generated on {report.generatedAt}</p>
              </div>

              <div className="text-right">
                <span className="text-xs font-semibold text-slate-400 block">Analysis Period</span>
                <span className="text-sm font-bold text-white">{report.period}</span>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-blue-400">1. Executive Overview</h3>
              <div className="bg-slate-950/60 rounded-xl p-4 border border-slate-800 text-xs text-slate-200 leading-relaxed font-sans">
                {report.executiveSummary}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400">2. Key Revenue Drivers</h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {report.keyDrivers.map((driver, idx) => (
                  <li key={idx} className="flex items-start space-x-2 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{driver}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-rose-400">3. Operational Bottlenecks & Contractions</h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {report.underperformingAreas.map((area, idx) => (
                  <li key={idx} className="flex items-start space-x-2 bg-slate-950/40 p-3 rounded-xl border border-slate-800/80">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0 mt-1.5"></span>
                    <span>{area}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">4. Recommended Action Items</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {report.actionItems.map((act, idx) => (
                  <div key={idx} className="bg-slate-950/80 rounded-xl p-3.5 border border-slate-800 text-xs text-slate-200">
                    <span className="font-bold text-amber-400 block mb-1">Action #{idx + 1}</span>
                    <span>{act}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
