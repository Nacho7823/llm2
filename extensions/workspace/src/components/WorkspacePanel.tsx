import React, { useState, useEffect } from 'react';
import { FileExplorer } from './FileExplorer';
import { FolderPickerModal } from './FolderPickerModal';

const API_BASE = 'http://localhost:3001';

export function WorkspacePanel() {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [workspaceDir, setWorkspaceDir] = useState<string>('');

  useEffect(() => {
    fetch(`${API_BASE}/api/workspace/workspace-extension/get-directory`)
      .then(res => res.json())
      .then(data => {
        if (data.workingDirectory) {
          setWorkspaceDir(data.workingDirectory);
        }
      })
      .catch(console.error);
  }, []);

  const handleSelectFolder = async (path: string) => {
    try {
      const response = await fetch(`${API_BASE}/api/workspace/workspace-extension/set-directory`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
      });
      if (response.ok) {
        setWorkspaceDir(path);
        setIsPickerOpen(false);
      }
    } catch (err) {
      console.error('Failed to update workspace:', err);
    }
  };

  return (
    <div className="flex flex-col h-full p-4 overflow-hidden">
      <div className="shrink-0 space-y-3 mb-6">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold text-[var(--text)] opacity-60 uppercase tracking-wider">Current Location</span>
          <button
            onClick={() => setIsPickerOpen(true)}
            className="flex items-center gap-1.5 text-[10px] text-[var(--accent)] font-bold bg-[var(--accent)]/10 hover:bg-[var(--accent)]/20 px-2 py-1 rounded transition-all"
          >
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
            Browse...
          </button>
        </div>
        
        <div className="flex items-center gap-2 p-2.5 bg-[var(--bg-secondary)] rounded border border-[var(--border)] text-[11px] text-[var(--text-h)] font-mono truncate" title={workspaceDir}>
          <svg className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
          </svg>
          {workspaceDir || 'No workspace set'}
        </div>
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex justify-between items-center mb-3 shrink-0">
          <span className="text-[10px] font-bold text-[var(--text)] uppercase tracking-wider">Project Files</span>
          <button
            onClick={() => window.dispatchEvent(new CustomEvent('refresh-files'))}
            className="p-1 text-[var(--text)] opacity-40 hover:opacity-100 hover:text-[var(--accent)] transition-all"
            title="Refresh files"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          {workspaceDir && <FileExplorer key={path => path} workspaceDir={workspaceDir} />}
        </div>
      </div>

      <FolderPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelect={handleSelectFolder}
        initialPath={workspaceDir}
      />
    </div>
  );
}