import { useState } from 'react';
import type { AppConfig, MCPServer } from '../../../shared/types';
import { configService } from '../services';
import { llmService } from '../services/llmService';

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
  const [isTestingLLM, setIsTestingLLM] = useState(false);
  const [llmTestResult, setLlmTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isFetchingModels, setIsFetchingModels] = useState(false);
  const [fetchModelsError, setFetchModelsError] = useState<string | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [mcpServers, setMcpServers] = useState<Record<string, MCPServer>>(
    config.mcp?.servers || config.mcp || {}
  );
  const [showMCPForm, setShowMCPForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mcpForm, setMcpForm] = useState<MCPServerFormData>({
    type: 'remote',
    name: '',
    url: '',
    command: '',
    headers: '',
    enabled: true
  });
  const [testingId, setTestingId] = useState<string | null>(null);
  const [isRestarting, setIsRestarting] = useState(false);
  const [testResults, setTestResults] = useState<Record<string, { success: boolean; message: string }>>({});
  const [activeTab, setActiveTab] = useState<'llm' | 'mcp' | 'ui' | 'advanced'>('llm');

  const handleSaveMCPServer = async () => {
    if (!mcpForm.name || (!mcpForm.url && !mcpForm.command)) return;
    
    try {
      let parsedHeaders = {};
      if (mcpForm.headers) {
        try {
          parsedHeaders = JSON.parse(mcpForm.headers);
        } catch (e) {
          alert('Invalid JSON in Headers field');
          return;
        }
      }

      const serverData = {
        type: mcpForm.type,
        name: mcpForm.name,
        url: mcpForm.type === 'remote' ? mcpForm.url : undefined,
        command: mcpForm.type === 'local' ? mcpForm.command.split(' ').filter(Boolean) : undefined,
        headers: parsedHeaders,
        enabled: mcpForm.enabled
      };

      if (editingId) {
        const updated = await configService.updateMCPServer(editingId, serverData);
        setMcpServers(prev => ({ ...prev, [editingId]: updated }));
      } else {
        const server = await configService.addMCPServer(serverData);
        setMcpServers(prev => ({ ...prev, [server.id]: server }));
      }
      
      setShowMCPForm(false);
      setEditingId(null);
      setMcpForm({ type: 'remote', name: '', url: '', command: '', headers: '', enabled: true });
    } catch (error) {
      console.error('Failed to save MCP server:', error);
    }
  };

  const handleEditClick = (id: string, server: MCPServer) => {
    setEditingId(id);
    setMcpForm({
      type: server.type,
      name: server.name,
      url: server.url || '',
      command: server.command?.join(' ') || '',
      headers: JSON.stringify(server.headers || {}),
      enabled: server.enabled
    });
    setShowMCPForm(true);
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
  const handleRestartMCP = async () => {
    setIsRestarting(true);
    try {
      const result = await configService.restartMCPServers();
      if (result.success) {
        alert('MCP Servers restarted successfully');
      } else {
        alert('Failed to restart MCP Servers: ' + result.error);
      }
    } catch (error) {
      alert('Error restarting MCP Servers: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsRestarting(false);
    }
  };


  const handleSaveLLM = async () => {
    setIsSaving(true);
    try {
      await onUpdateLLM(localLLM);
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestLLM = async () => {
    setIsTestingLLM(true);
    setLlmTestResult(null);
    try {
      const response = await fetch('/api/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: localLLM.model || 'default',
          messages: [{ role: 'user', content: 'Say "Connection successful!"' }],
          stream: false
        })
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.message || error.error || `Error: ${response.statusText}`);
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || 'Empty response';
      setLlmTestResult({ success: true, message: content });
    } catch (error) {
      setLlmTestResult({ 
        success: false, 
        message: error instanceof Error ? error.message : 'Test failed' 
      });
    } finally {
      setIsTestingLLM(false);
    }
  };

  const handleFetchModels = async () => {
    setIsFetchingModels(true);
    setFetchModelsError(null);
    try {
      const models = await llmService.fetchModels();
      setAvailableModels(models);
      if (models.length > 0 && !models.includes(localLLM.model)) {
        setLocalLLM(prev => ({ ...prev, model: models[0] }));
      }
    } catch (error) {
      setFetchModelsError(error instanceof Error ? error.message : 'Failed to fetch models');
    } finally {
      setIsFetchingModels(false);
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'llm':
        return (
          <section className="animate-slide-in-right space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-[var(--text-h)] flex items-center gap-2 mb-4">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                LLM Configuration
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-2">Provider</label>
                  <select
                    value={localLLM.provider}
                    onChange={(e) => setLocalLLM({ ...localLLM, provider: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="openai">OpenAI</option>
                    <option value="ollama">Ollama</option>
                    <option value="anthropic">Anthropic</option>
                    <option value="google">Google Gemini</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-2">Model</label>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <select
                        value={availableModels.includes(localLLM.model) ? localLLM.model : '__custom__'}
                        onChange={(e) => {
                          if (e.target.value === '__custom__') {
                            setLocalLLM({ ...localLLM, model: '' });
                          } else {
                            setLocalLLM({ ...localLLM, model: e.target.value });
                          }
                        }}
                        className="flex-1 rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        {availableModels.length === 0 && (
                          <option value="__custom__">Enter custom model...</option>
                        )}
                        {availableModels.map((model) => (
                          <option key={model} value={model}>{model}</option>
                        ))}
                        {availableModels.length > 0 && (
                          <option value="__custom__">Custom...</option>
                        )}
                      </select>
                      <button
                        onClick={handleFetchModels}
                        disabled={isFetchingModels}
                        className="px-3 py-2 bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] hover:border-[var(--accent)] rounded-lg text-xs font-medium disabled:opacity-50 transition-all"
                        title="Fetch available models"
                      >
                        {isFetchingModels ? (
                          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                          </svg>
                        ) : (
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {!availableModels.includes(localLLM.model) && localLLM.model && (
                      <input
                        type="text"
                        value={localLLM.model}
                        onChange={(e) => setLocalLLM({ ...localLLM, model: e.target.value })}
                        className="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none"
                        placeholder="Enter custom model name"
                      />
                    )}
                    {fetchModelsError && (
                      <p className="text-xs text-red-500">{fetchModelsError}</p>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-2">API Key</label>
                  <input
                    type="password"
                    value={localLLM.apiKey || ''}
                    onChange={(e) => setLocalLLM({ ...localLLM, apiKey: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none"
                    placeholder="sk-..."
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-2">Base URL</label>
                  <input
                    type="text"
                    value={localLLM.baseUrl || ''}
                    onChange={(e) => setLocalLLM({ ...localLLM, baseUrl: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none"
                    placeholder="https://api.openai.com/v1"
                  />
                </div>
                {llmTestResult && (
                  <div className={`p-3 rounded-lg text-xs font-medium ${
                    llmTestResult.success ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'
                  }`}>
                    {llmTestResult.message}
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={handleTestLLM}
                    disabled={isTestingLLM || isSaving}
                    className="flex-1 px-4 py-3 bg-[var(--bg)] border border-[var(--border)] text-[var(--text-h)] font-semibold rounded-lg hover:bg-[var(--bg-secondary)] disabled:opacity-50 transition-all shadow-sm"
                  >
                    {isTestingLLM ? 'Testing...' : 'Test API'}
                  </button>
                  <button
                    onClick={handleSaveLLM}
                    disabled={isSaving || isTestingLLM}
                    className="flex-[2] px-4 py-3 bg-[var(--accent)] text-white font-semibold rounded-lg hover:opacity-90 disabled:opacity-50 transition-all shadow-sm"
                  >
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      case 'mcp':
        return (
          <section className="animate-slide-in-right space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-[var(--text-h)] flex items-center gap-2 mb-4">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
                </svg>
                MCP Integrations
              </h3>
              <div className="flex gap-2 mb-4">
                <button
                  onClick={() => {
                    setEditingId(null);
                    setMcpForm({ type: 'remote', name: '', url: '', command: '', headers: '', enabled: true });
                    setShowMCPForm(true);
                  }}
                  className="flex-1 px-4 py-2.5 bg-[var(--accent)] text-white font-semibold rounded-lg hover:opacity-90 transition-all text-sm flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                  </svg>
                  Add Integration
                </button>
                <button
                  onClick={handleRestartMCP}
                  disabled={isRestarting}
                  className="px-4 py-2.5 bg-[var(--bg)] border border-[var(--border)] text-[var(--text-h)] font-semibold rounded-lg hover:bg-[var(--bg-secondary)] transition-all text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <svg className={`w-4 h-4 ${isRestarting ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  {isRestarting ? 'Restarting...' : 'Restart Servers'}
                </button>
              </div>
              <div className="space-y-3">
                {Object.entries(mcpServers).map(([id, server]) => (
                  <div key={id} className="flex items-center justify-between p-3 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={server.enabled}
                        onChange={(e) => handleToggleMCPServer(id, e.target.checked)}
                        className="w-4 h-4 rounded border-[var(--border)] accent-[var(--accent)]"
                      />
                      <div>
                        <div className="font-medium text-[var(--text-h)]">{server.name}</div>
                        <div className="text-[10px] text-[var(--text)] font-mono opacity-70">
                          {server.type === 'remote' ? server.url : server.command?.join(' ')}
                        </div>
                        {testResults[id] && (
                          <div className={`mt-1 text-[10px] font-medium flex items-center gap-1 ${
                            testResults[id].success ? 'text-green-500' : 'text-red-500'
                          }`}>
                            {testResults[id].success ? (
                              <>
                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                                </svg>
                                {testResults[id].message}
                              </>
                            ) : (
                              <>
                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                {testResults[id].message}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleTestMCPServer(id)}
                        disabled={testingId === id}
                        className="px-3 py-1.5 text-xs bg-[var(--accent)]/10 text-[var(--accent)] rounded hover:bg-[var(--accent)]/20 disabled:opacity-50 font-medium"
                      >
                        {testingId === id ? '...' : 'Test'}
                      </button>
                      <button
                        onClick={() => handleEditClick(id, server)}
                        className="p-1.5 text-[var(--text)] opacity-50 hover:opacity-100 hover:bg-[var(--bg)] rounded transition-colors"
                        title="Edit Server"
                      >
                         <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                         </svg>
                      </button>
                      <button
                        onClick={() => handleDeleteMCPServer(id)}
                        className="p-1.5 text-red-400 hover:text-red-500 hover:bg-red-500/10 rounded transition-colors"
                        title="Delete Server"
                      >
                         <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                         </svg>
                      </button>
                    </div>
                  </div>
                ))}

                {showMCPForm && (
                  <div className="space-y-4 p-4 bg-[var(--bg-secondary)] border border-[var(--border)] rounded-lg animate-slide-in">
                    <h4 className="text-xs font-bold text-[var(--accent)] uppercase tracking-widest">
                      {editingId ? 'Edit MCP Server' : 'Add New MCP Server'}
                    </h4>
                    <div>
                      <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-2">Type</label>
                      <select
                        value={mcpForm.type}
                        onChange={(e) => setMcpForm({ ...mcpForm, type: e.target.value as 'remote' | 'local' })}
                        className="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)]"
                      >
                        <option value="remote">Remote (HTTP)</option>
                        <option value="local">Local (Command)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-2">Name</label>
                      <input
                        type="text"
                        value={mcpForm.name}
                        onChange={(e) => setMcpForm({ ...mcpForm, name: e.target.value })}
                        className="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)]"
                        placeholder="My MCP Server"
                      />
                    </div>
                    {mcpForm.type === 'remote' ? (
                      <div>
                        <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-2">URL</label>
                        <input
                          type="text"
                          value={mcpForm.url}
                          onChange={(e) => setMcpForm({ ...mcpForm, url: e.target.value })}
                          className="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)]"
                          placeholder="https://mcp.example.com/mcp"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-2">Command</label>
                        <input
                          type="text"
                          value={mcpForm.command}
                          onChange={(e) => setMcpForm({ ...mcpForm, command: e.target.value })}
                          className="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)]"
                          placeholder="npx @example/mcp-server"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-2">Headers (JSON)</label>
                      <textarea
                        value={mcpForm.headers}
                        onChange={(e) => setMcpForm({ ...mcpForm, headers: e.target.value })}
                        className="w-full rounded-lg border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] font-mono text-[10px] h-20 outline-none focus:border-[var(--accent)]"
                        placeholder='{ "Authorization": "Bearer ..." }'
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={handleSaveMCPServer}
                        className="flex-1 px-4 py-2.5 bg-[var(--accent)] text-white font-semibold rounded-lg hover:opacity-90 transition-all"
                      >
                        {editingId ? 'Save Changes' : 'Add Server'}
                      </button>
                      <button
                        onClick={() => {
                          setShowMCPForm(false);
                          setEditingId(null);
                          setMcpForm({ type: 'remote', name: '', url: '', command: '', headers: '', enabled: true });
                        }}
                        className="px-4 py-2.5 bg-[var(--bg)] border border-[var(--border)] text-[var(--text-h)] rounded-lg hover:bg-[var(--bg-secondary)]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      case 'ui':
        return (
          <section className="animate-slide-in-right space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-[var(--text-h)] flex items-center gap-2 mb-4">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
                </svg>
                Interface
              </h3>
              <div>
                <label className="block text-xs font-bold text-[var(--text)] uppercase tracking-wider mb-4">Theme Preference</label>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    onClick={() => onUpdateUI({ theme: 'light' })}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                      config.ui.theme === 'light'
                        ? 'border-[var(--accent)] bg-[var(--accent)]/5'
                        : 'border-[var(--border)] hover:border-[var(--accent)]/30'
                    }`}
                  >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    <span className="text-sm font-semibold">Light</span>
                  </button>
                  <button
                    onClick={() => onUpdateUI({ theme: 'dark' })}
                    className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${
                      config.ui.theme === 'dark'
                        ? 'border-[var(--accent)] bg-[var(--accent)]/5'
                        : 'border-[var(--border)] hover:border-[var(--accent)]/30'
                    }`}
                  >
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
                    </svg>
                    <span className="text-sm font-semibold">Dark</span>
                  </button>
                </div>
              </div>
            </div>
          </section>
        );
      case 'advanced':
        return (
          <section className="animate-slide-in-right space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-red-500 flex items-center gap-2 mb-4">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                Advanced Settings
              </h3>
              <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl">
                <p className="text-sm text-[var(--text)] mb-4 leading-relaxed">
                  Resetting your configuration will clear all API keys, custom model endpoints, and MCP server associations. This action is permanent.
                </p>
                <button
                  onClick={onReset}
                  className="px-6 py-2.5 bg-red-500 text-white font-bold rounded-lg hover:bg-red-600 transition-colors shadow-sm"
                >
                  Factory Reset
                </button>
              </div>
            </div>
          </section>
        );
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-[var(--bg-secondary)] overflow-hidden">

      {/* Content Area */}
      <div className="flex-1 p-6 overflow-y-auto">
        {renderContent()}
      </div>

      {/* Bottom Navigation */}
      <div className="h-16 bg-[var(--bg)] border-t border-[var(--border)] flex items-center justify-around px-4">
        {[
          { id: 'llm', label: 'Models', icon: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
          { id: 'mcp', label: 'Tools', icon: 'M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01' },
          { id: 'ui', label: 'UI', icon: 'M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01' },
          { id: 'advanced', label: 'More', icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex flex-col items-center gap-1 transition-all ${
              activeTab === tab.id ? 'text-[var(--accent)] scale-110' : 'text-[var(--text)] opacity-60 hover:opacity-100'
            }`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d={tab.icon} />
            </svg>
            <span className="text-[10px] font-bold uppercase tracking-widest">{tab.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}