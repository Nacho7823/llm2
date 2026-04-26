import { useState } from 'react';
import type { AppConfig, MCPServer } from '../../../shared/types';
import { configService } from '../services';

interface SettingsProps {
  config: AppConfig;
  onUpdateLLM: (config: Partial<AppConfig['llm']>) => Promise<void>;
  onUpdateUI: (config: Partial<AppConfig['ui']>) => Promise<void>;
  onReset: () => Promise<void>;
}

interface MCPServerFormData {
  type: 'remote' | 'local';
  name: string;
  url: string;
  command: string;
  headers: string;
  enabled: boolean;
}

export function Settings({ config, onUpdateLLM, onUpdateUI, onReset }: SettingsProps) {
  const [localLLM, setLocalLLM] = useState(config.llm);
  const [isSaving, setIsSaving] = useState(false);
  const [mcpServers, setMcpServers] = useState<Record<string, MCPServer>>(
    config.mcp?.servers || config.mcp || {}
  );
  const [showMCPForm, setShowMCPForm] = useState(false);
  const [mcpForm, setMcpForm] = useState<MCPServerFormData>({
    type: 'remote',
    name: '',
    url: '',
    command: '',
    headers: '',
    enabled: true
  });
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string }>>({});

  const handleSaveLLM = async () => {
    setIsSaving(true);
    try {
      await onUpdateLLM(localLLM);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddMCPServer = async () => {
    if (!mcpForm.name || !mcpForm.url && !mcpForm.command) return;
    
    const headers: Record<string, string> = {};
    if (mcpForm.headers) {
      try {
        const parsed = JSON.parse(mcpForm.headers);
        Object.assign(headers, parsed);
      } catch {
        // Ignore invalid JSON
      }
    }

    try {
      const server = await configService.addMCPServer({
        type: mcpForm.type,
        name: mcpForm.name,
        url: mcpForm.type === 'remote' ? mcpForm.url : undefined,
        command: mcpForm.type === 'local' ? mcpForm.command.split(' ').filter(Boolean) : undefined,
        headers: Object.keys(headers).length > 0 ? headers : undefined,
        enabled: mcpForm.enabled
      });
      setMcpServers(prev => ({ ...prev, [server.id]: server }));
      setShowMCPForm(false);
      setMcpForm({
        type: 'remote',
        name: '',
        url: '',
        command: '',
        headers: '',
        enabled: true
      });
    } catch (error) {
      console.error('Failed to add MCP server:', error);
    }
  };

  const handleDeleteMCPServer = async (id: string) => {
    try {
      await configService.deleteMCPServer(id);
      setMcpServers(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } catch (error) {
      console.error('Failed to delete MCP server:', error);
    }
  };

  const handleToggleMCPServer = async (id: string, enabled: boolean) => {
    try {
      await configService.updateMCPServer(id, { enabled });
      setMcpServers(prev => ({
        ...prev,
        [id]: { ...prev[id], enabled }
      }));
    } catch (error) {
      console.error('Failed to toggle MCP server:', error);
    }
  };

  const handleTestMCPServer = async (id: string) => {
    setTestingId(id);
    try {
      const result = await configService.testMCPServer(id);
      setTestResults(prev => ({
        ...prev,
        [id]: {
          success: result.success,
          message: result.success 
            ? `Connected! Found ${(result.tools as unknown[])?.length || 0} tools`
            : result.error || 'Connection failed'
        }
      }));
    } catch (error) {
      setTestResults(prev => ({
        ...prev,
        [id]: { success: false, message: error instanceof Error ? error.message : 'Test failed' }
      }));
    } finally {
      setTestingId(null);
    }
  };

  return (
    <div class="max-w-2xl mx-auto p-6 space-y-8">
      <div>
        <h2 class="text-2xl font-bold text-[var(--text-h)]">Settings</h2>
        <p class="text-[var(--text)] mt-1">Configure your LLM and preferences</p>
      </div>

      <section class="bg-[var(--border)] rounded-xl p-6 space-y-4">
        <h3 class="text-lg font-semibold text-[var(--text-h)] flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          LLM Configuration
        </h3>

        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">Provider</label>
            <select
              value={localLLM.provider}
              onChange={(e) => setLocalLLM({ ...localLLM, provider: e.target.value })}
              class="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="openai">OpenAI</option>
              <option value="ollama">Ollama</option>
              <option value="anthropic">Anthropic</option>
              <option value="google">Google Gemini</option>
            </select>
          </div>

          <div>
            <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">Model</label>
            <input
              type="text"
              value={localLLM.model}
              onChange={(e) => setLocalLLM({ ...localLLM, model: e.target.value })}
              class="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none"
              placeholder="gpt-4o"
            />
          </div>

          <div>
            <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">API Key</label>
            <input
              type="password"
              value={localLLM.apiKey || ''}
              onChange={(e) => setLocalLLM({ ...localLLM, apiKey: e.target.value })}
              class="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none"
              placeholder="sk-..."
            />
          </div>

          <div>
            <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">Base URL</label>
            <input
              type="text"
              value={localLLM.baseUrl || ''}
              onChange={(e) => setLocalLLM({ ...localLLM, baseUrl: e.target.value })}
              class="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none"
              placeholder="https://api.openai.com/v1"
            />
          </div>

          <button
            onClick={handleSaveLLM}
            disabled={isSaving}
            class="px-4 py-2.5 bg-[var(--accent)] text-white rounded-lg hover:opacity-90 disabled:opacity-50"
          >
            {isSaving ? 'Saving...' : 'Save LLM Settings'}
          </button>
        </div>
      </section>

      <section class="bg-[var(--border)] rounded-xl p-6 space-y-4">
        <h3 class="text-lg font-semibold text-[var(--text-h)] flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
          </svg>
          MCP Servers
        </h3>

        <div class="space-y-3">
          {Object.entries(mcpServers).map(([id, server]) => (
            <div key={id} class="flex items-center justify-between p-3 bg-[var(--bg)] rounded-lg">
              <div class="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={server.enabled}
                  onChange={(e) => handleToggleMCPServer(id, e.target.checked)}
                  class="w-4 h-4 rounded border-[var(--border)]"
                />
                <div>
                  <div class="font-medium text-[var(--text-h)]">{server.name}</div>
                  <div class="text-xs text-[var(--text)]">
                    {server.type === 'remote' ? server.url : server.command?.join(' ')}
                  </div>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <button
                  onClick={() => handleTestMCPServer(id)}
                  disabled={testingId === id}
                  class="px-3 py-1.5 text-sm bg-[var(--accent)]/20 text-[var(--accent)] rounded hover:bg-[var(--accent)]/30 disabled:opacity-50"
                >
                  {testingId === id ? 'Testing...' : 'Test'}
                </button>
                <button
                  onClick={() => handleDeleteMCPServer(id)}
                  class="px-3 py-1.5 text-sm text-red-500 hover:bg-red-500/20 rounded"
                >
                  Delete
                </button>
              </div>
              {testResults[id] && (
                <div class={`text-xs mt-1 ${testResults[id].success ? 'text-green-500' : 'text-red-500'}`}>
                  {testResults[id].message}
                </div>
              )}
            </div>
          ))}
        </div>

        {showMCPForm ? (
          <div class="space-y-4 p-4 bg-[var(--bg)] rounded-lg">
            <div>
              <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">Type</label>
              <select
                value={mcpForm.type}
                onChange={(e) => setMcpForm({ ...mcpForm, type: e.target.value as 'remote' | 'local' })}
                class="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)]"
              >
                <option value="remote">Remote (HTTP)</option>
                <option value="local">Local (Command)</option>
              </select>
            </div>
            <div>
              <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">Name</label>
              <input
                type="text"
                value={mcpForm.name}
                onChange={(e) => setMcpForm({ ...mcpForm, name: e.target.value })}
                class="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)]"
                placeholder="My MCP Server"
              />
            </div>
            {mcpForm.type === 'remote' ? (
              <div>
                <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">URL</label>
                <input
                  type="text"
                  value={mcpForm.url}
                  onChange={(e) => setMcpForm({ ...mcpForm, url: e.target.value })}
                  class="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)]"
                  placeholder="https://mcp.example.com/mcp"
                />
              </div>
            ) : (
              <div>
                <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">Command</label>
                <input
                  type="text"
                  value={mcpForm.command}
                  onChange={(e) => setMcpForm({ ...mcpForm, command: e.target.value })}
                  class="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)]"
                  placeholder="npx @example/mcp-server"
                />
              </div>
            )}
            <div>
              <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">Headers (JSON, optional)</label>
              <input
                type="text"
                value={mcpForm.headers}
                onChange={(e) => setMcpForm({ ...mcpForm, headers: e.target.value })}
                class="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)]"
                placeholder='{"Authorization": "Bearer ..."}'
              />
            </div>
            <div class="flex gap-2">
              <button
                onClick={handleAddMCPServer}
                class="px-4 py-2 bg-[var(--accent)] text-white rounded-lg hover:opacity-90"
              >
                Add Server
              </button>
              <button
                onClick={() => setShowMCPForm(false)}
                class="px-4 py-2 bg-[var(--border)] text-[var(--text-h)] rounded-lg hover:opacity-90"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setShowMCPForm(true)}
            class="px-4 py-2.5 border border-[var(--border)] text-[var(--text-h)] rounded-lg hover:bg-[var(--border)]/50"
          >
            + Add MCP Server
          </button>
        )}
      </section>

      <section class="bg-[var(--border)] rounded-xl p-6 space-y-4">
        <h3 class="text-lg font-semibold text-[var(--text-h)] flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
          </svg>
          Appearance
        </h3>

        <div>
          <label class="block text-sm font-medium mb-2 text-[var(--text-h)]">Theme</label>
          <div class="flex gap-3">
            <button
              onClick={() => onUpdateUI({ theme: 'light' })}
              class={`flex-1 p-4 rounded-lg border-2 transition-all ${
                config.ui.theme === 'light'
                  ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                  : 'border-[var(--border)] hover:border-[var(--accent)]/50'
              }`}
            >
              <div class="text-center">
                <svg class="w-8 h-8 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                <span class="text-sm font-medium">Light</span>
              </div>
            </button>
            <button
              onClick={() => onUpdateUI({ theme: 'dark' })}
              class={`flex-1 p-4 rounded-lg border-2 transition-all ${
                config.ui.theme === 'dark'
                  ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                  : 'border-[var(--border)] hover:border-[var(--accent)]/50'
              }`}
            >
              <div class="text-center">
                <svg class="w-8 h-8 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                </svg>
                <span class="text-sm font-medium">Dark</span>
              </div>
            </button>
          </div>
        </div>
      </section>

      <section class="bg-red-500/10 border border-red-500/30 rounded-xl p-6">
        <h3 class="text-lg font-semibold text-red-500 flex items-center gap-2">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          Danger Zone
        </h3>
        <p class="text-sm text-[var(--text)] mt-1 mb-4">These actions cannot be undone</p>
        <button
          onClick={onReset}
          class="px-4 py-2.5 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
        >
          Reset to Defaults
        </button>
      </section>
    </div>
  );
}