import React, { useState } from 'react';
import { SidebarSection, Slider } from './SidebarModules';
import { useConfigStore } from '../store/configStore';
import { FileExplorer, FolderPickerModal } from '.';
import { AgentsSection } from './AgentsSection';

interface RightSidebarProps {
  isOpen: boolean;
}

export function RightSidebar({ isOpen }: RightSidebarProps) {
  const { config, setLLMConfig, updateConfig } = useConfigStore();
  const mcpServers = config.mcp?.servers || {};
  const [activeTab, setActiveTab] = useState<'config' | 'workspace' | 'agents'>('config');
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const handleSelectFolder = async (path: string) => {
    try {
      const response = await fetch('/api/workspace/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path })
      });
      if (response.ok) {
        updateConfig({ openDirectory: path });
        setIsPickerOpen(false);
        window.location.reload(); 
      }
    } catch (err) {
      console.error('Failed to update workspace:', err);
    }
  };

  const handlePickPath = () => {
    setIsPickerOpen(true);
  };

  const isWorkspaceEnabled = mcpServers.file?.enabled ?? true;

  const handleToggleWorkspace = () => {
    const newEnabled = !isWorkspaceEnabled;
    updateConfig({
      mcp: {
        ...config.mcp,
        servers: {
          ...mcpServers,
          file: {
            ...(mcpServers.file || { type: 'local', name: 'file', command: ['npx', '-y', '@modelcontextprotocol/server-filesystem', '{openDirectory}'] }),
            enabled: newEnabled
          }
        }
      }
    });
  };

  if (!isOpen) return null;

  return (
    <aside className="w-80 h-full bg-[var(--bg-secondary)] border-l border-[var(--border)] flex flex-col animate-slide-in-right shrink-0">
      {/* Tabs Header */}
      <div className="flex border-b border-[var(--border)] bg-[var(--bg)]/30">
        <button 
          onClick={() => setActiveTab('config')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'config' ? 'text-[var(--accent)] border-b-2 border-[var(--accent)] bg-[var(--bg)]/50' : 'text-[var(--text)] opacity-50 hover:opacity-80'}`}
        >
          Config
        </button>
        <button 
          onClick={() => setActiveTab('workspace')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'workspace' ? 'text-[var(--accent)] border-b-2 border-[var(--accent)] bg-[var(--bg)]/50' : 'text-[var(--text)] opacity-50 hover:opacity-80'}`}
        >
          Workspace
        </button>
        <button 
          onClick={() => setActiveTab('agents')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-all ${activeTab === 'agents' ? 'text-[var(--accent)] border-b-2 border-[var(--accent)] bg-[var(--bg)]/50' : 'text-[var(--text)] opacity-50 hover:opacity-80'}`}
        >
          Agents
        </button>
      </div>

      <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
        {activeTab === 'config' ? (
          <div className="animate-in fade-in slide-in-from-left-2 duration-300">
            {/* LLM Configuration */}
            <SidebarSection title="Model Parameters">
              <Slider 
                label="Temperature" 
                value={config.llm.temperature ?? 0.7} 
                min={0} max={2} step={0.1} 
                onChange={(v) => setLLMConfig({ temperature: v })} 
              />
              <Slider 
                label="Max Tokens" 
                value={config.llm.maxTokens ?? 2048} 
                min={1} max={8192} step={64} 
                onChange={(v) => setLLMConfig({ maxTokens: v })} 
              />
            </SidebarSection>

            <hr className="border-[var(--border)] mb-6 opacity-30" />

            {/* Active Tools */}
            <SidebarSection title="Active Tools (MCP)">
              <div className="space-y-2">
                {Object.entries(mcpServers).map(([id, server]) => (
                  <div 
                    key={id} 
                    className={`flex items-center justify-between p-2.5 bg-[var(--bg)] rounded-lg border transition-all hover:border-[var(--accent)]/30 group ${server.enabled ? 'border-[var(--border)]' : 'border-dashed border-[var(--border)] opacity-60'}`}
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${server.enabled ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-gray-400'}`} />
                      <span className="truncate text-[11px] text-[var(--text-h)] font-semibold group-hover:text-[var(--accent)] transition-colors">{server.name}</span>
                    </div>
                    <div className="text-[9px] text-[var(--text)] opacity-40 font-mono uppercase">{server.type}</div>
                  </div>
                ))}
                {Object.keys(mcpServers).length === 0 && (
                  <div className="text-[10px] text-[var(--text)] opacity-50 italic text-center py-4 bg-[var(--bg)]/50 rounded-lg border border-dashed border-[var(--border)]">
                    No MCP servers connected
                  </div>
                )}
              </div>
            </SidebarSection>
          </div>
        ) : activeTab === 'workspace' ? (
          <div className="animate-in fade-in slide-in-from-right-2 duration-300">
            {/* Workspace Section */}
            <SidebarSection 
              title="Workspace Directory" 
              action={
                <div className="flex items-center gap-3">
                  <button 
                    onClick={handleToggleWorkspace}
                    className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${isWorkspaceEnabled ? 'bg-[var(--accent)]' : 'bg-gray-700'}`}
                  >
                    <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isWorkspaceEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
                  </button>
                  <button 
                    onClick={handlePickPath}
                    disabled={!isWorkspaceEnabled}
                    className={`flex items-center gap-1 text-[10px] text-[var(--accent)] font-bold bg-[var(--accent)]/10 px-2 py-1 rounded transition-all ${!isWorkspaceEnabled ? 'opacity-30 cursor-not-allowed' : 'hover:opacity-80'}`}
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                    </svg>
                    Browse...
                  </button>
                </div>
              }
            >
              <div className={`transition-all duration-300 ${!isWorkspaceEnabled ? 'opacity-30 pointer-events-none grayscale' : ''}`}>
                <div className="mb-4">
                <div className="flex items-center gap-2 p-3 bg-[var(--bg)] rounded-lg border border-[var(--border)] text-[10px] text-[var(--text)] group hover:border-[var(--accent)]/30 transition-all mb-4">
                  <svg className="w-4 h-4 text-[var(--accent)] shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                  </svg>
                  <span className="truncate font-mono" title={config.openDirectory}>{config.openDirectory || 'No workspace set'}</span>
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
              </div>
            </div>
          </SidebarSection>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-right-2 duration-300">
          <AgentsSection />
        </div>
      )}
    </div>
      
      <FolderPickerModal 
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        onSelect={handleSelectFolder}
        initialPath={config.openDirectory}
      />

      {/* Footer info */}
      <div className="p-3 border-t border-[var(--border)] bg-[var(--bg)]/50 text-[9px] text-[var(--text)] opacity-40 flex justify-between">
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
          <span>Connected</span>
        </div>
        <span>v1.0.0</span>
      </div>
    </aside>
  );
}
