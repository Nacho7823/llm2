import React from 'react';
import { WorkspacePanel } from './components/WorkspacePanel';

export function App() {
  return (
    <div className="w-full h-full bg-[var(--bg)] text-[var(--text)]">
      <header className="flex items-center justify-between px-4 py-2 border-b border-[var(--border)] bg-[var(--bg-secondary)]">
        <h1 className="text-sm font-semibold text-[var(--text-h)]">Workspace</h1>
      </header>
      <div className="flex-1 min-h-0 overflow-hidden p-4">
        <WorkspacePanel />
      </div>
    </div>
  );
}