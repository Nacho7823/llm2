import React, { useState, useEffect } from 'react';
import type { FileInfo } from '../../../shared/types';

interface FolderPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (path: string) => void;
  initialPath?: string;
}

export function FolderPickerModal({ isOpen, onClose, onSelect, initialPath }: FolderPickerModalProps) {
  const [currentPath, setCurrentPath] = useState(initialPath || '');
  const [parentPath, setParentPath] = useState('');
  const [folders, setFolders] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFolders = async (path: string) => {
    setLoading(true);
    setError(null);
    try {
      const url = `/api/workspace/files?path=${encodeURIComponent(path)}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to read directory');
      const data = await response.json();
      
      setCurrentPath(data.currentPath);
      setParentPath(data.parentPath);
      setFolders(data.files.filter((f: FileInfo) => f.isDirectory));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchFolders(initialPath || '');
    }
  }, [isOpen, initialPath]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-xl shadow-2xl w-full max-w-lg flex flex-col max-h-[80vh] overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--bg)]/50">
          <h2 className="text-sm font-bold text-[var(--text-h)] uppercase tracking-wider">Select Workspace Folder</h2>
          <button onClick={onClose} className="text-[var(--text)] opacity-50 hover:opacity-100 transition-opacity">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Current Path Navigation */}
        <div className="p-3 bg-[var(--bg)] border-b border-[var(--border)] flex items-center gap-2 overflow-hidden">
          <button 
            onClick={() => fetchFolders(parentPath)}
            className="p-1.5 rounded hover:bg-[var(--bg-secondary)] text-[var(--accent)] transition-colors shrink-0"
            title="Go up"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
            </svg>
          </button>
          <div className="text-[11px] font-mono text-[var(--text)] opacity-70 truncate select-all">
            {currentPath}
          </div>
        </div>

        {/* Folder List */}
        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar min-h-[300px]">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-full gap-3 py-20">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--accent)]"></div>
              <span className="text-xs text-[var(--text)] opacity-50">Reading folders...</span>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-lg text-xs text-red-400 m-2">
              {error}
            </div>
          ) : (
            <div className="space-y-1">
              {folders.map((folder) => (
                <button
                  key={folder.path}
                  onClick={() => fetchFolders(folder.path)}
                  className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-[var(--bg)] transition-all group border border-transparent hover:border-[var(--accent)]/20"
                >
                  <svg className="w-5 h-5 text-blue-400 group-hover:scale-110 transition-transform" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
                  </svg>
                  <span className="text-xs text-[var(--text-h)] font-medium truncate group-hover:text-[var(--accent)]">{folder.name}</span>
                </button>
              ))}
              {folders.length === 0 && (
                <div className="text-center py-20 opacity-30 italic text-sm">
                  No subfolders found
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--border)] bg-[var(--bg)]/50 flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 py-2 text-xs font-semibold text-[var(--text)] hover:bg-[var(--bg)] rounded-lg transition-colors border border-[var(--border)]"
          >
            Cancel
          </button>
          <button 
            onClick={() => onSelect(currentPath)}
            className="flex-1 py-2 text-xs font-bold bg-[var(--accent)] text-white rounded-lg hover:opacity-90 transition-opacity shadow-lg shadow-[var(--accent)]/20"
          >
            Select Folder
          </button>
        </div>
      </div>
    </div>
  );
}
