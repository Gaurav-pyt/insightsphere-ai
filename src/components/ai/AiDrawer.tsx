import React, { useEffect, useRef, useState } from 'react';
import { X, Bot, Send, Sparkles, Trash2, Copy, Check, Database, Cpu } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, Tooltip } from 'recharts';
import type { Dataset } from '../../types/bi';
import { askCopilot } from '../../utils/copilotEngine';
import type { CopilotReply, ChatTurn, CopilotMemory, CopilotChart } from '../../utils/copilotEngine';
import { getCustomApiKey } from '../../utils/aiEngine';
import { getNumericColumns } from '../../utils/analyticsEngine';

interface AiDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  dataset: Dataset;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  time: string;
  reply?: CopilotReply;
}

const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/* ---------- light markdown: **bold**, bullets, numbered lines ---------- */
function renderInline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-semibold text-white">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

const RichText: React.FC<{ text: string }> = ({ text }) => (
  <div className="space-y-1.5">
    {text.split('\n').map((line, i) => {
      const t = line.trim();
      if (!t) return <div key={i} className="h-1" />;
      const bullet = t.match(/^[•\-*]\s+(.*)$/);
      const numbered = t.match(/^(\d+)\.\s+(.*)$/);
      if (bullet)
        return (
          <div key={i} className="flex gap-2 pl-1">
            <span className="text-blue-400 mt-[1px]">•</span>
            <span>{renderInline(bullet[1])}</span>
          </div>
        );
      if (numbered)
        return (
          <div key={i} className="flex gap-2 pl-1">
            <span className="text-blue-400 font-mono text-[11px] mt-[1px]">{numbered[1]}.</span>
            <span>{renderInline(numbered[2])}</span>
          </div>
        );
      return <p key={i}>{renderInline(t)}</p>;
    })}
  </div>
);

const MiniChart: React.FC<{ chart: CopilotChart }> = ({ chart }) => (
  <div className="mt-3 h-32 rounded-xl bg-slate-950/60 border border-slate-800 p-2">
    <ResponsiveContainer width="100%" height="100%">
      {chart.kind === 'area' ? (
        <AreaChart data={chart.data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="copilotFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.4} />
              <stop offset="100%" stopColor="#60a5fa" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" hide />
          <Tooltip
            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 10, fontSize: 11, color: '#fff' }}
            formatter={(v: any, n: any) => [Number.isFinite(Number(v)) ? Number(v).toLocaleString() : '—', n === 'forecast' ? 'Forecast' : chart.valueLabel]}
          />
          <Area type="monotone" dataKey="value" stroke="#60a5fa" strokeWidth={2} fill="url(#copilotFill)" />
          <Area type="monotone" dataKey="forecast" stroke="#a78bfa" strokeWidth={2} strokeDasharray="4 3" fill="transparent" />
        </AreaChart>
      ) : (
        <BarChart data={chart.data} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
          <XAxis dataKey="label" hide />
          <Tooltip
            cursor={{ fill: 'rgba(148,163,184,0.08)' }}
            contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: 10, fontSize: 11, color: '#fff' }}
            formatter={(v: any) => [Number(v).toLocaleString(), chart.valueLabel]}
          />
          <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} />
        </BarChart>
      )}
    </ResponsiveContainer>
  </div>
);

export const AiDrawer: React.FC<AiDrawerProps> = ({ isOpen, onClose, dataset }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const memory = useRef<CopilotMemory>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const numeric = getNumericColumns(dataset);
  const primary = numeric.find((c) => ['revenue', 'mrr', 'profit'].includes(c.toLowerCase())) ?? numeric[0] ?? 'revenue';
  const segment = dataset.columns.find((c) => c.type === 'string' && c.uniqueCount <= 12)?.name;
  const starters = [
    'Summarise this dataset',
    `How is ${primary} trending?`,
    segment ? `Break down ${primary} by ${segment}` : `Highest ${primary}`,
    `Forecast ${primary} for next quarter`,
    'Any anomalies?',
    'Which metrics are related?',
  ];

  const { provider } = getCustomApiKey();
  const engineLabel = provider === 'openai' ? 'GPT-4o mini' : provider === 'gemini' ? 'Gemini' : 'Local analytics engine';

  // New dataset → fresh conversation
  useEffect(() => {
    setMessages([]);
    memory.current = {};
  }, [dataset.id]);

  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 50);
  }, [isOpen]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const send = async (raw?: string) => {
    const text = (raw ?? input).trim();
    if (!text || isTyping) return;
    const userMsg: Message = { id: `u-${Date.now()}`, role: 'user', text, time: now() };
    const history: ChatTurn[] = messages.map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    try {
      const reply = await askCopilot(text, dataset, history, memory.current);
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'assistant', text: reply.text, time: now(), reply }]);
    } finally {
      setIsTyping(false);
    }
  };

  const copy = async (m: Message) => {
    try {
      await navigator.clipboard.writeText(m.text.replace(/\*\*/g, ''));
      setCopiedId(m.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px]" onClick={onClose} />

      <aside className="drawer-enter relative w-full max-w-[440px] h-full flex flex-col bg-slate-950/95 backdrop-blur-xl border-l border-slate-800 shadow-2xl shadow-black/60">
        {/* Header */}
        <div className="relative px-5 pt-5 pb-4 border-b border-slate-800/80 overflow-hidden">
          <div className="absolute -top-16 -right-10 w-48 h-48 rounded-full bg-violet-600/20 blur-3xl pointer-events-none" />
          <div className="relative flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
                  <Sparkles className="w-5 h-5" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-slate-950" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">InsightSphere Co-Pilot</h3>
                <p className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Cpu className="w-3 h-3" />
                  {engineLabel}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  onClick={() => {
                    setMessages([]);
                    memory.current = {};
                  }}
                  className="p-2 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-slate-800/70"
                  title="Clear conversation"
                  aria-label="Clear conversation"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={onClose}
                className="p-2 rounded-lg text-slate-500 hover:text-white hover:bg-slate-800/70"
                aria-label="Close co-pilot"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="relative mt-3 inline-flex items-center gap-1.5 max-w-full text-[11px] text-slate-300 bg-slate-900/80 border border-slate-800 rounded-full px-2.5 py-1">
            <Database className="w-3 h-3 text-blue-400 shrink-0" />
            <span className="truncate">{dataset.name}</span>
            <span className="text-slate-500 shrink-0">· {dataset.rows.length} rows</span>
          </div>
        </div>

        {/* Conversation */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {messages.length === 0 && (
            <div className="view-enter pt-6 text-center">
              <div className="mx-auto w-14 h-14 rounded-3xl bg-gradient-to-br from-blue-500/20 to-violet-600/20 border border-indigo-500/30 flex items-center justify-center mb-4">
                <Bot className="w-7 h-7 text-indigo-300" />
              </div>
              <h4 className="text-lg font-bold shine-text">What do you want to know?</h4>
              <p className="text-xs text-slate-400 mt-1 mb-6">
                I answer from the numbers in your selected dataset, with charts where useful.
              </p>
              <div className="grid grid-cols-2 gap-2 text-left">
                {starters.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-xs text-slate-300 bg-slate-900/70 hover:bg-slate-800/80 border border-slate-800 hover:border-indigo-500/40 rounded-xl px-3 py-2.5 transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="view-enter flex justify-end">
                <div className="max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-br from-blue-600 to-indigo-600 text-white text-[13px] px-4 py-2.5 shadow-lg shadow-blue-900/30">
                  {m.text}
                  <div className="text-[10px] text-blue-100/60 mt-1 text-right">{m.time}</div>
                </div>
              </div>
            ) : (
              <div key={m.id} className="view-enter flex gap-2.5 group">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="rounded-2xl rounded-tl-md bg-slate-900/80 border border-slate-800 text-slate-300 text-[13px] leading-relaxed px-4 py-3">
                    <RichText text={m.text} />
                    {m.reply?.chart && m.reply.chart.data.length > 1 && <MiniChart chart={m.reply.chart} />}
                  </div>
                  <div className="flex items-center gap-2 mt-1 pl-1 text-[10px] text-slate-500">
                    <span>{m.time}</span>
                    {m.reply && m.reply.source !== 'local' && <span className="uppercase tracking-wide">· {m.reply.source}</span>}
                    <button
                      onClick={() => copy(m)}
                      className="opacity-0 group-hover:opacity-100 flex items-center gap-1 hover:text-slate-300 transition-opacity"
                    >
                      {copiedId === m.id ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copiedId === m.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  {m === lastAssistant && !isTyping && m.reply?.suggestions && m.reply.suggestions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {m.reply.suggestions.map((s) => (
                        <button
                          key={s}
                          onClick={() => send(s)}
                          className="text-[11px] text-indigo-200 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 rounded-full px-2.5 py-1 transition-colors"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {isTyping && (
            <div className="flex gap-2.5 items-center">
              <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-white" />
              </div>
              <div className="rounded-2xl rounded-tl-md bg-slate-900/80 border border-slate-800 px-4 py-3 flex gap-1">
                <span className="typing-dot" />
                <span className="typing-dot" style={{ animationDelay: '0.15s' }} />
                <span className="typing-dot" style={{ animationDelay: '0.3s' }} />
              </div>
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="px-4 pb-4 pt-3 border-t border-slate-800/80">
          <div className="flex items-end gap-2 rounded-2xl bg-slate-900/90 border border-slate-700/70 focus-within:border-indigo-500/60 focus-within:shadow-[0_0_0_3px_rgba(99,102,241,0.15)] transition-all px-3 py-2">
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(120, e.target.scrollHeight)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={`Ask about ${primary}, trends, forecasts…`}
              className="flex-1 resize-none bg-transparent text-[13px] text-slate-100 placeholder:text-slate-500 focus:outline-none py-1.5 max-h-[120px]"
              aria-label="Message the co-pilot"
            />
            <button
              onClick={() => send()}
              disabled={!input.trim() || isTyping}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 disabled:from-slate-700 disabled:to-slate-700 disabled:text-slate-500 text-white flex items-center justify-center shrink-0 transition-all active:scale-95"
              aria-label="Send"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10px] text-slate-600 mt-2 text-center">
            <span className="kbd">Enter</span> send · <span className="kbd">Shift</span>+<span className="kbd">Enter</span> new line · <span className="kbd">Esc</span> close
          </p>
        </div>
      </aside>
    </div>
  );
};
