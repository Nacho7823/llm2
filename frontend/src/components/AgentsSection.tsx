import React, { useState, useEffect } from 'react';
import { useAgentStore } from '../store/agentStore';
import { useConfigStore } from '../store/configStore';
import { SidebarSection } from './SidebarModules';

export function AgentsSection() {
  const { agents, fetchAgents, addAgent, updateAgent, deleteAgent } = useAgentStore();
  const { config, setLLMConfig } = useConfigStore();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [prompt, setPrompt] = useState('');

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  const handleSave = async () => {
    if (!name.trim() || !prompt.trim()) return;
    
    if (editingId) {
      await updateAgent(editingId, { name, systemPrompt: prompt });
    } else {
      await addAgent(name, prompt);
    }
    resetForm();
  };

  const resetForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setName('');
    setPrompt('');
  };

  const startEdit = (agent: any) => {
    setEditingId(agent.id);
    setName(agent.name);
    setPrompt(agent.systemPrompt);
    setIsAdding(true);
  };

  return (
    <div className="space-y-4">
      {!isAdding ? (
        <>
          <button 
            onClick={() => setIsAdding(true)}
            className="w-full py-2 bg-[var(--accent)]/10 text-[var(--accent)] text-[10px] font-bold uppercase rounded-lg border border-[var(--accent)]/20 hover:bg-[var(--accent)]/20 transition-all mb-2"
          >
            + New Agent
          </button>
          <div className="space-y-2">
            {agents.map(agent => {
              const isActive = config.llm.systemPrompt === agent.systemPrompt;
              return (
                <div 
                  key={agent.id} 
                  className={`p-3 bg-[var(--bg)] rounded-lg border transition-all group ${
                    isActive ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]/30' : 'border-[var(--border)] hover:border-[var(--accent)]/30'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <span 
                      className={`font-bold text-[11px] cursor-pointer hover:text-[var(--accent)] truncate mr-2 ${
                        isActive ? 'text-[var(--accent)]' : 'text-[var(--text-h)]'
                      }`}
                      onClick={() => setLLMConfig({ systemPrompt: agent.systemPrompt })}
                      title="Apply system prompt"
                    >
                      {agent.name} {isActive && '✓'}
                    </span>
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all shrink-0">
                      <button onClick={() => startEdit(agent)} className="text-[9px] text-[var(--accent)] uppercase font-bold">Edit</button>
                      <button onClick={() => deleteAgent(agent.id)} className="text-[9px] text-red-500/60 uppercase font-bold hover:text-red-500">Del</button>
                    </div>
                  </div>
                  <p className="text-[10px] text-[var(--text)] opacity-60 line-clamp-2 italic">"{agent.systemPrompt}"</p>
                </div>
              );
            })}
            {agents.length === 0 && (
              <div className="text-[10px] text-[var(--text)] opacity-50 italic text-center py-8 bg-[var(--bg)]/50 rounded-lg border border-dashed border-[var(--border)]">
                No custom agents yet
              </div>
            )}
          </div>
        </>
      ) : (
        <SidebarSection title={editingId ? "Edit Agent" : "New Agent"}>
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="text-[9px] font-bold text-[var(--text)] uppercase opacity-50">Name</label>
              <input 
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg p-2 text-xs text-[var(--text-h)] outline-none focus:ring-1 focus:ring-[var(--accent)] transition-all"
                placeholder="e.g. Code Reviewer"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[9px] font-bold text-[var(--text)] uppercase opacity-50">System Prompt</label>
              <textarea 
                className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg p-2 text-xs text-[var(--text-h)] outline-none focus:ring-1 focus:ring-[var(--accent)] min-h-[150px] resize-none transition-all"
                placeholder="Instructions for the agent..."
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
              />
            </div>
            <div className="flex gap-2 pt-2">
              <button 
                onClick={handleSave} 
                className="flex-1 py-2 bg-[var(--accent)] text-white text-[10px] font-bold uppercase rounded-lg hover:opacity-90 transition-all"
              >
                Save
              </button>
              <button 
                onClick={resetForm} 
                className="px-3 py-2 bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-[10px] font-bold uppercase rounded-lg hover:bg-[var(--border)] transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        </SidebarSection>
      )}
    </div>
  );
}

