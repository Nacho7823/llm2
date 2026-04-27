import { useExtensions } from '../hooks';
import { useNavigate } from 'react-router-dom';

interface ExtensionUI {
  route: string;
  title: string;
}

export function ExtensionsPage() {
  const { extensions, isLoading, toggleExtension, loadExtensions, restartExtension } = useExtensions();
  const navigate = useNavigate();

  return (
    <div className="flex-1 p-6 overflow-y-auto bg-[var(--bg)]">
      <div className="max-w-4xl mx-auto">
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
          <h1 className="text-2xl font-bold text-[var(--text-h)]">Extensions</h1>
          <button
            onClick={() => loadExtensions()}
            className="px-4 py-2 rounded-lg border border-[var(--border)] hover:bg-[var(--border)] transition-colors"
          >
            Refresh
          </button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="flex gap-2">
              <span className="w-3 h-3 rounded-full bg-[var(--accent)] animate-bounce" />
              <span className="w-3 h-3 rounded-full bg-[var(--accent)] animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-3 h-3 rounded-full bg-[var(--accent)] animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        {!isLoading && extensions.length === 0 && (
          <div className="text-center py-12">
            <svg className="w-16 h-16 mx-auto mb-4 text-[var(--text)] opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
            </svg>
            <h3 className="text-lg font-medium text-[var(--text-h)]">No Extensions</h3>
            <p className="text-[var(--text)] mt-2">Add extensions to the extensions folder to get started</p>
          </div>
        )}

        <div className="space-y-4">
          {Array.isArray(extensions) && extensions.map((ext) => (
            <div
              key={ext.id}
              className="bg-[var(--border)] rounded-xl p-5 flex items-center justify-between"
            >
              <div>
                <h3 className="font-medium text-[var(--text-h)]">{ext.name}</h3>
                <p className="text-sm text-[var(--text)] mt-1">{ext.description}</p>
                <p className="text-xs text-[var(--text)] mt-1 opacity-70">v{ext.version}</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => navigate(`/extensions/${ext.id}`)}
                  className="px-4 py-2 rounded-lg bg-[var(--bg)] text-[var(--text-h)] hover:bg-[var(--bg)]/80"
                >
                  Open
                </button>
                {ext.enabled && (
                  <button
                    onClick={() => restartExtension(ext.id)}
                    className="p-2 rounded-lg bg-[var(--bg)] text-[var(--text-h)] hover:bg-[var(--bg)]/80"
                    title="Restart Extension"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={() => toggleExtension(ext.id)}
                  className={`px-4 py-2 rounded-lg transition-all ${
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