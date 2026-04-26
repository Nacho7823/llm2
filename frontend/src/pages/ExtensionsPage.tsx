import { useExtensions } from '../hooks';
import { useNavigate } from 'react-router-dom';

interface ExtensionUI {
  route: string;
  title: string;
}

export function ExtensionsPage() {
  const { extensions, isLoading, toggleExtension, loadExtensions } = useExtensions();
  const navigate = useNavigate();

  return (
    <div class="flex-1 p-6 overflow-y-auto bg-[var(--bg)]">
      <div class="max-w-4xl mx-auto">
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
          <h1 class="text-2xl font-bold text-[var(--text-h)]">Extensions</h1>
          <button
            onClick={() => loadExtensions()}
            class="px-4 py-2 rounded-lg border border-[var(--border)] hover:bg-[var(--border)] transition-colors"
          >
            Refresh
          </button>
        </div>

        {isLoading && (
          <div class="flex items-center justify-center py-12">
            <div class="flex gap-2">
              <span class="w-3 h-3 rounded-full bg-[var(--accent)] animate-bounce" />
              <span class="w-3 h-3 rounded-full bg-[var(--accent)] animate-bounce" style={{ animationDelay: '150ms' }} />
              <span class="w-3 h-3 rounded-full bg-[var(--accent)] animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        {!isLoading && extensions.length === 0 && (
          <div class="text-center py-12">
            <svg class="w-16 h-16 mx-auto mb-4 text-[var(--text)] opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
            </svg>
            <h3 class="text-lg font-medium text-[var(--text-h)]">No Extensions</h3>
            <p class="text-[var(--text)] mt-2">Add extensions to the extensions folder to get started</p>
          </div>
        )}

        <div class="space-y-4">
          {Array.isArray(extensions) && extensions.map((ext) => (
            <div
              key={ext.id}
              class="bg-[var(--border)] rounded-xl p-5 flex items-center justify-between"
            >
              <div>
                <h3 class="font-medium text-[var(--text-h)]">{ext.name}</h3>
                <p class="text-sm text-[var(--text)] mt-1">{ext.description}</p>
                <p class="text-xs text-[var(--text)] mt-1 opacity-70">v{ext.version}</p>
              </div>
              <div class="flex items-center gap-3">
                <button
                  onClick={() => navigate(`/extensions/${ext.id}`)}
                  class="px-4 py-2 rounded-lg bg-[var(--bg)] text-[var(--text-h)] hover:bg-[var(--bg)]/80"
                >
                  Open
                </button>
                <button
                  onClick={() => toggleExtension(ext.id)}
                  class={`px-4 py-2 rounded-lg transition-all ${
                    ext.enabled
                      ? 'bg-green-500 text-white hover:bg-green-600'
                      : 'bg-[var(--bg)] text-[var(--text-h)] hover:bg-[var(--bg)]/80'
                  }`}
                >
                  {ext.enabled ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}