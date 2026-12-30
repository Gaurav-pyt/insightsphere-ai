import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Database, CornerDownLeft, ArrowUp, ArrowDown } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface Command {
  id: string;
  label: string;
  section: string;
  icon: LucideIcon;
  hint?: string;
  keywords?: string;
  run: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  commands: Command[];
}

/** Every query character must appear in order (simple fuzzy match). Lower score = better. */
function fuzzyScore(text: string, query: string): number {
  const t = text.toLowerCase();
  const q = query.toLowerCase().trim();
  if (!q) return 0;
  const direct = t.indexOf(q);
  if (direct >= 0) return direct;
  let ti = 0;
  let gaps = 0;
  for (const ch of q) {
    const found = t.indexOf(ch, ti);
    if (found < 0) return -1;
    gaps += found - ti;
    ti = found + 1;
  }
  // Reject matches whose letters are scattered too far apart
  if (gaps > q.length * 3) return -1;
  return 100 + gaps;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, commands }) => {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    return commands
      .map((c) => ({ c, s: fuzzyScore(`${c.label} ${c.section} ${c.keywords ?? ''}`, query) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => (query ? a.s - b.s : 0))
      .map((x) => x.c);
  }, [commands, query]);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!isOpen) return null;

  const runAt = (i: number) => {
    const cmd = results[i];
    if (!cmd) return;
    onClose();
    cmd.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runAt(active);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  // Group while preserving result order
  const sections: { name: string; items: { cmd: Command; idx: number }[] }[] = [];
  results.forEach((cmd, idx) => {
    let s = sections.find((x) => x.name === cmd.section);
    if (!s) sections.push((s = { name: cmd.section, items: [] }));
    s.items.push({ cmd, idx });
  });

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[12vh] px-4" onMouseDown={onClose}>
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" />
      <div
        role="dialog"
        aria-label="Command palette"
        onMouseDown={(e) => e.stopPropagation()}
        className="view-enter relative w-full max-w-xl rounded-2xl border border-slate-700/70 bg-slate-900/95 shadow-2xl shadow-blue-950/50 overflow-hidden"
      >
        <div className="flex items-center px-4 border-b border-slate-800">
          <Search className="w-4 h-4 text-slate-500" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Jump to a tab, dataset or action…"
            className="flex-1 bg-transparent px-3 py-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <span className="kbd">Esc</span>
        </div>

        <div ref={listRef} className="max-h-[50vh] overflow-y-auto py-2">
          {results.length === 0 && (
            <div className="px-4 py-8 text-center text-xs text-slate-500">No matches for “{query}”.</div>
          )}
          {sections.map((s) => (
            <div key={s.name} className="pb-1">
              <div className="px-4 pt-2 pb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">{s.name}</div>
              {s.items.map(({ cmd, idx }) => {
                const Icon = cmd.icon ?? Database;
                const isActive = idx === active;
                return (
                  <button
                    key={cmd.id}
                    data-idx={idx}
                    onMouseMove={() => setActive(idx)}
                    onClick={() => runAt(idx)}
                    className={`w-full flex items-center justify-between px-4 py-2 text-left text-sm transition-colors ${
                      isActive ? 'bg-blue-600/15 text-white' : 'text-slate-300'
                    }`}
                  >
                    <span className="flex items-center space-x-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 ${
                          isActive ? 'bg-blue-500/20 border-blue-500/40 text-blue-300' : 'bg-slate-800/60 border-slate-700/60 text-slate-400'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span className="truncate">{cmd.label}</span>
                    </span>
                    {cmd.hint && <span className="text-[11px] text-slate-500 shrink-0 ml-3">{cmd.hint}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between px-4 py-2 border-t border-slate-800 text-[10px] text-slate-500">
          <span className="flex items-center space-x-1.5">
            <ArrowUp className="w-3 h-3" />
            <ArrowDown className="w-3 h-3" />
            <span>navigate</span>
            <CornerDownLeft className="w-3 h-3 ml-2" />
            <span>select</span>
          </span>
          <span>InsightSphere command palette</span>
        </div>
      </div>
    </div>
  );
};
