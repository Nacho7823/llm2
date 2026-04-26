import React from 'react';
import { SidebarSection, Slider } from './SidebarModules';
import { useConfigStore } from '../store/configStore';

interface RightSidebarProps {
  isOpen: boolean;
}

export function RightSidebar({ isOpen }: RightSidebarProps) {
  const { config } = useConfigStore();
  const mcpServers = config.mcp?.servers || {};

  if (!isOpen) return null;

  return (
    <aside className="w-80 h-full bg-[var(--bg-secondary)] border-l border-[var(--border)] p-4 overflow-y-auto animate-slide-in-right shrink-0">
      <SidebarSection title="System Message">
        <textarea 
          className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg p-3 text-xs text-[var(--text-h)] focus:ring-1 focus:ring-[var(--accent)] outline-none min-h-[100px] resize-none"
          placeholder="System instructions..."
          defaultValue="You are a helpful assistant."
        />
      </SidebarSection>

      <SidebarSection title="Model Parameters">
        <Slider 
          label="Temperature" 
          value={0.7} 
          min={0} max={2} step={0.1} 
          onChange={() => {}} 
        />
        <Slider 
          label="Max Tokens" 
          value={2048} 
          min={1} max={8192} step={1} 
          onChange={() => {}} 
        />
      </SidebarSection>

      <SidebarSection title="Active Tools (MCP)">
        <div className="space-y-2">
          {Object.entries(mcpServers).map(([id, server]) => (
            <div key={id} className="flex items-center gap-2 p-2 bg-[var(--bg)] rounded border border-[var(--border)] text-xs">
              <div className={`w-2 h-2 rounded-full ${server.enabled ? 'bg-green-500' : 'bg-gray-400'}`} />
              <span className="truncate text-[var(--text-h)] font-medium">{server.name}</span>
            </div>
          ))}
          {Object.keys(mcpServers).length === 0 && (
            <div className="text-[10px] text-[var(--text)] opacity-50 italic">No MCP servers connected</div>
          )}
        </div>
      </SidebarSection>
    </aside>
  );
}
