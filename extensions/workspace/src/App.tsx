import React, { useEffect } from 'react';
import { WorkspacePanel } from './components/WorkspacePanel';

export function App() {
  // Sync theme with parent if possible, otherwise default to dark
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <div className="w-full h-full bg-[var(--bg)] text-[var(--text)] font-sans antialiased">
      <div className="flex flex-col h-full">
        <header className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--bg-secondary)] shrink-0">
          <h1 className="text-[10px] font-bold text-[var(--text-h)] uppercase tracking-widest">Workspace</h1>
        </header>
        <main className="flex-1 overflow-hidden">
          <WorkspacePanel />
        </main>
      </div>
    </div>
  );
}