import { useConfig } from '../hooks';
import { Settings } from '../components/Settings';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export function SettingsPage() {
  const { config, isLoading, loadConfig, updateLLMConfig, updateUIConfig, resetConfig } = useConfig();
  const navigate = useNavigate();

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  if (isLoading) {
    return (
      <div className="flex-1 p-6 overflow-y-auto bg-[var(--bg)]">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-[var(--text)] hover:text-[var(--text-h)] transition-colors"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back
            </button>
            <h1 className="text-2xl font-bold text-[var(--text-h)]">Settings</h1>
            <div className="w-20" />
          </div>
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--accent)]"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-[var(--bg)] overflow-hidden">
      {/* Header Bar */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg-secondary)]">
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-[var(--text)] hover:text-[var(--accent)] transition-all font-medium"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Back
        </button>
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-bold text-[var(--text-h)] uppercase tracking-widest">Global Configuration</h1>
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        </div>
      </div>

      {/* Full Screen Settings Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <Settings
          config={config}
          onUpdateLLM={updateLLMConfig}
          onUpdateUI={updateUIConfig}
          onReset={resetConfig}
        />
      </div>
    </div>
  );
}