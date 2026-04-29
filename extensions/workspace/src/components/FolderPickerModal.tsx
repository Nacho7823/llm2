import React, { useState } from 'react';

const API_BASE = 'http://localhost:3001';

interface FolderPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (path: string) => void;
  initialPath?: string;
}

export function FolderPickerModal({ isOpen, onClose, onSelect, initialPath }: FolderPickerModalProps) {
  const [currentPath, setCurrentPath] = useState(initialPath || 'D:\\');
  const [items, setItems] = useState<Array<{ name: string; path: string; isDirectory: boolean }>>([]);
  const [loading, setLoading] = useState(false);

  // Reset path when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setCurrentPath(initialPath || 'D:\\');
    }
  }, [isOpen, initialPath]);

  const browsePath = async (path: string) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/api/workspace/workspace-extension/browse?path=${encodeURIComponent(path)}`);
      
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      const mappedItems = data.items.map((item: any) => ({
        name: item.name,
        path: item.path,
        isDirectory: item.isDirectory
      }));
      
      setItems(mappedItems);
      setCurrentPath(path);
    } catch (err) {
      console.error('Failed to browse path:', err);
      alert(`Error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = () => {
    if (currentPath) {
      onSelect(currentPath);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg p-6 w-96">
        <h2 className="text-sm font-bold text-[var(--text-h)] uppercase tracking-wider mb-4">
          Select Workspace Folder
        </h2>
        
        <input
          type="text"
          value={currentPath}
          onChange={(e) => setCurrentPath(e.target.value)}
          className="w-full p-2 bg-[var(--bg)] border border-[var(--border)] rounded text-[var(--text)] text-xs mb-4"
          placeholder="Enter path..."
        />

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => browsePath(currentPath)}
            className="px-3 py-1 bg-[var(--accent)] text-white rounded text-xs"
          >
            Browse
          </button>
        </div>

        <div className="max-h-40 overflow-y-auto mb-4">
          {items.filter(i => i.isDirectory).map((item) => (
            <div
              key={item.path}
              onClick={() => browsePath(item.path)}
              className="p-2 hover:bg-[var(--bg)] cursor-pointer text-xs text-[var(--text)]"
            >
              {item.name}
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1 border border-[var(--border)] rounded text-xs text-[var(--text)]"
          >
            Cancel
          </button>
          <button
            onClick={handleSelect}
            className="px-3 py-1 bg-[var(--accent)] text-white rounded text-xs"
          >
            Select
          </button>
        </div>
      </div>
    </div>
  );
}