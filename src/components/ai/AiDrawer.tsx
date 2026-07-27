import React, { useState } from 'react';
import {
  X,
  Bot,
  Send,
  Sparkles,
  User,
} from 'lucide-react';
import type { Dataset } from '../../types/bi';

interface AiDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  dataset: Dataset;
}

export const AiDrawer: React.FC<AiDrawerProps> = ({ isOpen, onClose, dataset }) => {
  const [messages, setMessages] = useState<
    { sender: 'ai' | 'user'; text: string; time: string }[]
  >([
    {
      sender: 'ai',
      text: `Hello! I am your InsightSphere AI Co-Pilot. I am connected to your dataset "${dataset.name}". How can I assist with trend analysis, anomaly investigations, or strategic forecasts today?`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  if (!isOpen) return null;

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMsg = {
      sender: 'user' as const,
      text: inputText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    const currentInput = inputText;
    setInputText('');
    setIsTyping(true);

    setTimeout(() => {
      let replyText = `Based on current records in ${dataset.name}, total analyzed metrics show steady positive variance. Would you like me to generate a formal PDF briefing or construct a predictive scenario model for this query?`;

      if (currentInput.toLowerCase().includes('revenue') || currentInput.toLowerCase().includes('mrr')) {
        replyText = `Revenue performance is trending upwards at +18.4% YoY. Regional breakdown indicates North America and APAC account for 68% of gross revenue volume.`;
      } else if (currentInput.toLowerCase().includes('churn') || currentInput.toLowerCase().includes('risk')) {
        replyText = `Net Churn Rate is stabilized at 1.8%. July saw a minor temporary spike to 4.8% which has since normalized following server maintenance.`;
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: replyText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsTyping(false);
    }, 1000);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md glass-panel border-l border-slate-700/80 shadow-2xl flex flex-col justify-between p-4 bg-slate-950/95 backdrop-blur-md">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md">
            <Bot className="w-4.5 h-4.5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">InsightSphere AI Co-Pilot</h3>
            <p className="text-[10px] text-slate-400">Contextual dataset assistant</p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex items-start space-x-2.5 ${
              m.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''
            }`}
          >
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                m.sender === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-900 border border-slate-800 text-blue-400'
              }`}
            >
              {m.sender === 'user' ? <User className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
            </div>

            <div
              className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-blue-600 text-white font-medium rounded-tr-none'
                  : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'
              }`}
            >
              <p>{m.text}</p>
              <span className="text-[9px] opacity-60 block mt-1 text-right">{m.time}</span>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex items-center space-x-2 text-xs text-slate-400">
            <Bot className="w-4 h-4 text-blue-400 animate-pulse" />
            <span>AI is analyzing dataset metrics...</span>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-800">
        <div className="relative">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask AI about this metric..."
            className="w-full bg-slate-900 border border-slate-700/80 rounded-xl pl-3 pr-10 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            onClick={handleSend}
            className="absolute right-1.5 top-1.5 bottom-1.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center transition-all"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
