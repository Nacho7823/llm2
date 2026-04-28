import React, { useState } from 'react';
import { FileExplorer } from './FileExplorer';
import { FolderPickerModal } from './FolderPickerModal';

export function WorkspacePanel() {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [workspaceDir, setWorkspaceDir] = useState<string>('');

  const handleSelectFolder = async (path: string) => {
    try {
      const response = await fetch('/api/workspace/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
      });
      if (response.ok) {
        setWorkspaceDir(path);
        setIsPickerOpen(false);
        window.location.reload();
      }
    } catch (err) {
      console.error('Failed to update workspace:', err);
    }
  };

  return (
    <div className="p-4">
      <div className="mb-4">
        <div className="flex items-center gap-2 p-3 bg-[var(--bg)] rounded-lg border border-[var(--border)] text-[10px] text-[var(--text)] group hover:border-[var(--accent)]/30 transition-all mb-4">
          <svg className="w-4 h-4 text-[var(--accent)] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          <span className="truncate font-mono" title={workspaceDir}>{workspaceDir || 'No workspace set'}</span>
        </div>

        <button
          onClick={() => setIsPickerOpen(true)}
          className="flex items-center gap-1 text-[10px] text-[var(--accent)] font-bold bg-[var(--accent)]/10 px-2 py-1 rounded transition-all hover:opacity-80"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          Browse...
        </button>
      </div>

      <div className="flex justify-between items-center mb-3">
        <span className="text-[10px] font-bold text-[var(--text)] uppercase tracking-wider">Project Files</span>
        <button
          onClick={() => window.location.reload()}
          className="text-[var(--text)] opacity-40 hover:opacity-100 hover:text-[var(--accent)] transition-all"
          title="Refresh files"
        >
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      <FileExplorer />

      <FolderPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelect={handleSelectFolder}
        initialPath={workspaceDir}
      />
    </div>
  );
}