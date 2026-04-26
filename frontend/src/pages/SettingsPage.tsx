import { useConfig } from '../hooks';
import { Settings } from '../components/Settings';
import { useNavigate } from 'react-router-dom';

export function SettingsPage() {
  const { config, updateLLMConfig, updateUIConfig, resetConfig } = useConfig();
  const navigate = useNavigate();

  return (
    <div class="flex-1 p-6 overflow-y-auto bg-[var(--bg)]">
      <div class="max-w-2xl mx-auto">
        <div class="flex items-center justify-between mb-6">
          <button
            onClick={() => navigate('/')}
            class="flex items-center gap-2 text-[var(--text)] hover:text-[var(--text-h)] transition-colors"
          >
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back
          </button>
          <h1 class="text-2xl font-bold text-[var(--text-h)]">Settings</h1>
          <div class="w-20" />
        </div>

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