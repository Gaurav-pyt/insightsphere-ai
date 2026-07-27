import React, { useState, useEffect } from 'react';
import { X, Key, Check, AlertCircle } from 'lucide-react';
import { getCustomApiKey, saveCustomApiKey } from '../../utils/aiEngine';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose }) => {
  const [provider, setProvider] = useState<'openai' | 'gemini' | 'none'>('none');
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const config = getCustomApiKey();
      setProvider(config.provider);
      setApiKey(config.key);
      setSaved(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    saveCustomApiKey(provider, apiKey);
    setSaved(true);
    setTimeout(() => {
      onClose();
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md glass-panel border border-slate-700/80 rounded-2xl shadow-2xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Key className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">AI Provider Settings</h3>
            <p className="text-xs text-slate-400">Configure custom OpenAI or Gemini API keys</p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">Select Provider</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'none', label: 'Built-in Engine' },
                { id: 'openai', label: 'OpenAI GPT-4' },
                { id: 'gemini', label: 'Google Gemini' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setProvider(item.id as any)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    provider === item.id
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-sm'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {provider !== 'none' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                {provider === 'openai' ? 'OpenAI Secret Key' : 'Gemini API Key'}
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={provider === 'openai' ? 'sk-proj-...' : 'AIzaSy...'}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex items-start space-x-2 text-xs text-slate-400">
            <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <span>
              {provider === 'none'
                ? 'Built-in engine provides instant offline analytical synthesis, statistical forecasting, and anomaly detection with zero setup required.'
                : 'Your API key is saved locally in your browser storage and used directly for custom query generation.'}
            </span>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              className="flex items-center space-x-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 transition-all"
            >
              {saved ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Saved!</span>
                </>
              ) : (
                <span>Save Key Settings</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
