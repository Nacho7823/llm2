import React, { useState } from 'react';
import { type Node } from '@xyflow/react';

interface NodeSidebarProps {
  node: Node | null;
  onUpdate: (id: string, data: any) => void;
  onClose: () => void;
  onTestAgent?: (id: string, config: any) => void;
}

export function NodeSidebar({ node, onUpdate, onClose, onTestAgent }: NodeSidebarProps) {
  const [activeTab, setActiveTab] = useState<'config' | 'test'>('config');
  const [testPrompt, setTestPrompt] = useState('');
  const [testResult, setTestResult] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);

  if (!node) return null;

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    onUpdate(node.id, { ...node.data, [name]: value });
  };

  const handleTest = async () => {
    if (!testPrompt.trim()) return;
    setIsTesting(true);
    setTestResult(null);
    try {
      // Access the callApi function via props or a shared context if needed, 
      // but here we expect the parent to handle it
      if (onTestAgent) {
        await onTestAgent(node.id, { prompt: testPrompt });
      }
    } catch (err) {
      setTestResult({ error: 'Failed to execute test' });
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="absolute right-0 top-0 bottom-0 w-[400px] bg-white border-l border-slate-200 shadow-2xl z-[100] flex flex-col animate-in slide-in-from-right duration-300">
      {/* Header */}
      <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
        <div className="flex flex-col">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></div>
            {node.type === 'agent' ? 'Agent Configuration' : 'Node Properties'}
          </h2>
          <span className="text-[10px] text-slate-400 font-mono mt-0.5">{node.id}</span>
        </div>
        <button onClick={onClose} className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-400 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 bg-slate-50/30">
        <button 
          onClick={() => setActiveTab('config')}
          className={`flex-1 py-2.5 text-xs font-bold transition-all ${activeTab === 'config' ? 'text-blue-600 border-b-2 border-blue-600 bg-white' : 'text-slate-400 hover:text-slate-600'}`}
        >
          SETTINGS
        </button>
        {node.type === 'agent' && (
          <button 
            onClick={() => setActiveTab('test')}
            className={`flex-1 py-2.5 text-xs font-bold transition-all ${activeTab === 'test' ? 'text-blue-600 border-b-2 border-blue-600 bg-white' : 'text-slate-400 hover:text-slate-600'}`}
          >
            PLAYGROUND
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {activeTab === 'config' ? (
          <>
            <section>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Display Name</label>
              <input
                type="text"
                name="label"
                value={node.data.label as string || ''}
                onChange={handleChange}
                className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                placeholder="e.g. Data Researcher"
              />
            </section>

            {node.type === 'agent' && (
              <>
                <section>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Agent Role</label>
                  <input
                    type="text"
                    name="role"
                    value={node.data.role as string || ''}
                    onChange={handleChange}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    placeholder="e.g. Senior Python Developer"
                  />
                </section>
                
                <section>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">System Prompt</label>
                    <span className="text-[10px] text-blue-500 font-bold cursor-help underline underline-offset-2">PROMPT TIPS</span>
                  </div>
                  <div className="relative group">
                    <textarea
                      name="instructions"
                      value={node.data.instructions as string || ''}
                      onChange={handleChange}
                      rows={12}
                      className="w-full px-3 py-3 bg-slate-900 border border-slate-800 rounded-lg text-slate-300 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all leading-relaxed scrollbar-thin scrollbar-thumb-slate-700"
                      placeholder="You are an AI agent specialized in..."
                    />
                    <div className="absolute right-2 bottom-2 text-[10px] text-slate-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      Markdown Supported
                    </div>
                  </div>
                </section>
              </>
            )}
          </>
        ) : (
          <div className="flex flex-col h-full gap-4">
            <div className="flex-1 bg-slate-50 rounded-xl border border-slate-200 p-4 overflow-y-auto">
              <div className="text-center py-10 opacity-40">
                <svg className="w-12 h-12 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-xs font-medium italic">Playground conversation will appear here...</p>
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Test User Input</label>
              <div className="relative">
                <textarea 
                  value={testPrompt}
                  onChange={(e) => setTestPrompt(e.target.value)}
                  className="w-full px-3 py-3 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none pr-12"
                  placeholder="Ask the agent something..."
                  rows={3}
                />
                <button 
                  onClick={handleTest}
                  disabled={isTesting || !testPrompt.trim()}
                  className="absolute right-2 bottom-2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
                >
                  {isTesting ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-4 bg-white border-t border-slate-100 shadow-[0_-4px_12px_rgba(0,0,0,0.02)]">
        <button 
          onClick={onClose}
          className="w-full py-3 bg-slate-900 hover:bg-black text-white font-bold rounded-xl text-xs transition-all shadow-lg shadow-slate-200 active:scale-[0.98]"
        >
          {activeTab === 'config' ? 'FINISH CONFIGURATION' : 'CLOSE PLAYGROUND'}
        </button>
      </div>
    </div>
  );
}
