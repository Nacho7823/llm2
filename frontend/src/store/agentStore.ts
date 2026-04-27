import { create } from 'zustand';
import type { CustomAgent } from '../../../shared/types/agent';

interface AgentState {
  agents: CustomAgent[];
  isLoading: boolean;
  error: string | null;

  fetchAgents: () => Promise<void>;
  addAgent: (name: string, systemPrompt: string) => Promise<void>;
  updateAgent: (id: string, updates: Partial<CustomAgent>) => Promise<void>;
  deleteAgent: (id: string) => Promise<void>;
}

export const useAgentStore = create<AgentState>((set) => ({
  agents: [],
  isLoading: false,
  error: null,

  fetchAgents: async () => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/agents');
      const data = await res.json();
      set({ agents: Array.isArray(data) ? data : [], isLoading: false });
    } catch (err) {
      set({ error: 'Failed to fetch agents', isLoading: false });
    }
  },

  addAgent: async (name, systemPrompt) => {
    try {
      const res = await fetch('/api/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, systemPrompt })
      });
      const newAgent = await res.json();
      set((state) => ({ agents: [newAgent, ...state.agents] }));
    } catch (err) {
      set({ error: 'Failed to add agent' });
    }
  },

  updateAgent: async (id, updates) => {
    try {
      const res = await fetch(`/api/agents/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const updatedAgent = await res.json();
      set((state) => ({
        agents: state.agents.map((a) => a.id === id ? updatedAgent : a)
      }));
    } catch (err) {
      set({ error: 'Failed to update agent' });
    }
  },

  deleteAgent: async (id) => {
    try {
      await fetch(`/api/agents/${id}`, { method: 'DELETE' });
      set((state) => ({
        agents: state.agents.filter((a) => a.id !== id)
      }));
    } catch (err) {
      set({ error: 'Failed to delete agent' });
    }
  }
}));
