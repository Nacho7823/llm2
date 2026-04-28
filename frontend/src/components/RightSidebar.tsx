import React, { useState } from 'react';
import { SidebarSection, Slider } from './SidebarModules';
import { useConfigStore } from '../store/configStore';
import { AgentsSection } from './AgentsSection';

interface RightSidebarProps {
  isOpen: boolean;
}

export function RightSidebar({ isOpen }: RightSidebarProps) {
  const { config, setLLMConfig } = useConfigStore();
  const mcpServers = config.mcp?.servers || {};
  const [activeTab, setActiveTab] = useState<'config' | 'agents'>('config');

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
        ) : (
          <div className="animate-in fade-in slide-in-from-right-2 duration-300">
            <AgentsSection />
          </div>
        )}
      </div>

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
