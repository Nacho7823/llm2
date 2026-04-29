import React, { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:3000';

function join(...parts: string[]) {
  return parts.join('/').replace(/\/+/g, '/');
}

interface FileInfo {
  name: string;
  path: string;
  isDirectory: boolean;
  size: number;
  updatedAt: number;
}

export function FileExplorer({ workspaceDir }: { workspaceDir: string }) {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchFiles = async () => {
    if (!workspaceDir) return;
    
    setLoading(true);
    setError(null);
    
    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        const response = await fetch(`${API_BASE}/api/extensions/workspace/call`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            method: 'mcp.callTool',
            args: {
              toolName: 'workspace-filesystem_list_directory',
              arguments: { path: workspaceDir }
            }
          })
        });

        if (!response.ok) {
          if (response.status === 500 && attempt < 4) {
            // Wait longer between retries - MCP restart can take time
            await new Promise(r => setTimeout(r, 2000 * (attempt + 1)));
            continue;
          }
          throw new Error('Failed to fetch files');
        }
        
        const data = await response.json();
        
        if (data.error) {
          throw new Error(data.error.message || 'MCP tool error');
        }
        
        if (data.result?.isError) {
          const errorText = data.result.content?.[0]?.text || 'Unknown error';
          throw new Error(errorText);
        }
        
        const contentText = data.result?.content?.[0]?.text;
        if (!contentText) {
          setFiles([]);
          setError(null);
          return;
        }
        
        if (contentText.startsWith('Access denied') || contentText.includes('not in')) {
          throw new Error(contentText);
        }
        
        let mcpFiles: any[] = [];
        
        try {
          mcpFiles = JSON.parse(contentText);
        } catch (parseErr) {
          const lines = contentText.trim().split('\n');
          mcpFiles = lines
            .map(line => {
              const match = line.match(/^\[(FILE|DIR)\]\s*(.+)$/);
              if (match) {
                return {
                  name: match[2].trim(),
                  type: match[1] === 'DIR' ? 'directory' : 'file',
                  path: join(workspaceDir, match[2].trim())
                };
              }
              return null;
            })
            .filter(Boolean);
        }
        
        if (mcpFiles.length === 0) {
          setFiles([]);
          setError(null);
          return;
        }
        
        const mappedFiles: FileInfo[] = mcpFiles.map((file: any) => ({
          name: file.name,
          path: file.path,
          isDirectory: file.type === 'directory',
          size: file.size || 0,
          updatedAt: Date.now()
        }));
        
        setFiles(mappedFiles);
        setError(null);
        return;
      } catch (err) {
        if (attempt < 2) {
          await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
        }
      }
    }
    
    setError('Failed to load files');
    setLoading(false);
  };

  useEffect(() => {
    if (workspaceDir) {
      fetchFiles();
    }
  }, [workspaceDir]);

  useEffect(() => {
    const handleRefresh = () => fetchFiles();
    window.addEventListener('refresh-files', handleRefresh);
    return () => window.removeEventListener('refresh-files', handleRefresh);
  }, [workspaceDir]);

  if (loading && files.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[var(--accent)]"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 bg-red-500/10 border border-red-500/20 rounded text-[10px] text-red-400">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-1 max-h-[300px] overflow-y-auto pr-1">
      {files.length === 0 && (
        <div className="text-[10px] text-[var(--text)] opacity-50 italic py-2">
          Directory is empty
        </div>
      )}
      {files.map((file) => (
        <div
          key={file.path}
          className="flex items-center gap-2 p-1.5 hover:bg-[var(--bg)] rounded transition-colors group cursor-default"
          title={file.path}
        >
          {file.isDirectory ? (
            <svg className="w-3.5 h-3.5 text-blue-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5 text-gray-400 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
            </svg>
          )}
          <span className="text-[11px] text-[var(--text-h)] truncate group-hover:text-[var(--accent)] transition-colors">
            {file.name}
          </span>
        </div>
      ))}
    </div>
  );
}
