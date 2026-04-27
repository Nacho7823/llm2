import React, { useState, useEffect } from 'react';
import { type Node } from '@xyflow/react';
import { SidebarTab } from './sidebar/SidebarUI';
import { ConfigTab } from './sidebar/ConfigTab';
import { ResultsTab } from './sidebar/ResultsTab';

interface NodeSidebarProps {
  node: Node | null;
  onUpdate: (id: string, data: any) => void;
  onClose: () => void;
  onTestAgent?: (id: string, config: any, onChunk?: (chunk: string) => void) => Promise<string>;
}

export function NodeSidebar({ node, onUpdate, onClose, onTestAgent }: NodeSidebarProps) {
  const [activeTab, setActiveTab] = useState<'config' | 'test' | 'output'>('config');
  const [testPrompt, setTestPrompt] = useState('');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [localData, setLocalData] = useState<any>(null);

  useEffect(() => {
    if (node) {
      setLocalData(node.data);
      setTestResult(null);
      setTestPrompt('');
      
      // If node has output or status is completed, show output tab
      if (node.data.output || node.data.status === 'completed' || node.data.lastDecision) {
        setActiveTab('output');
      } else {
        setActiveTab('config');
      }
    } else {
      setLocalData(null);
    }
  }, [node?.id, node?.data?.output, node?.data?.status, node?.data?.lastDecision]);

  if (!node || !localData) {
    return (
      <div className="node-sidebar" style={sidebarStyle}>
        <div style={headerStyle}>
          <h2 style={titleStyle}>Node Settings</h2>
          <button onClick={onClose} style={closeButtonStyle} title="Collapse Sidebar">
            <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
        <div style={{ padding: '40px 20px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
          <svg style={{ width: '32px', height: '32px', margin: '0 auto 12px', opacity: 0.3 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 15a2 2 0 100-4 2 2 0 000 4zM8 15v4m4-12v12m4-8a2 2 0 100-4 2 2 0 000 4zM16 11v8" />
          </svg>
          <p>Select a node on the canvas to configure its properties and view execution results.</p>
        </div>
      </div>
    );
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const updatedData = { ...localData, [name]: value };
    setLocalData(updatedData);
    onUpdate(node.id, updatedData);
  };

  const handleTest = async () => {
    if (!testPrompt.trim() || !onTestAgent) return;
    setIsTesting(true);
    setTestResult('');
    try {
      const result = await onTestAgent(node.id, { prompt: testPrompt }, (chunk) => {
        setTestResult(chunk);
      });
      setTestResult(result);
    } catch (err) {
      setTestResult('Error: Failed to execute test');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="node-sidebar" style={sidebarStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <div>
          <h2 style={titleStyle}>{localData.label || 'Node Settings'}</h2>
          <div style={idStyle}>ID: {node.id.split('-')[0]}...</div>
        </div>
        <button onClick={onClose} style={closeButtonStyle} title="Collapse Sidebar">
          <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div style={tabsContainerStyle}>
        <SidebarTab active={activeTab === 'config'} onClick={() => setActiveTab('config')} label="Config" />
        {(node.type === 'agent' || node.type === 'conditionalAgent') && (
          <SidebarTab active={activeTab === 'test'} onClick={() => setActiveTab('test')} label="Playground" />
        )}
        <SidebarTab active={activeTab === 'output'} onClick={() => setActiveTab('output')} label="Results" />
      </div>

      {/* Content */}
      <div style={contentStyle} className="custom-scrollbar">
        {activeTab === 'config' && (
          <ConfigTab nodeType={node.type || ''} localData={localData} handleInputChange={handleInputChange} />
        )}

        {activeTab === 'test' && (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '16px' }}>
            <div style={playgroundResultStyle}>
              {testResult ? (
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  <div style={responseHeaderStyle}>Response</div>
                  {testResult}
                </div>
              ) : (
                <div style={emptyPlaygroundStyle}>
                  <svg style={{ width: '32px', height: '32px', margin: '0 auto 12px', opacity: 0.3 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                  <p>Send a message to test logic.</p>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <textarea
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                placeholder="Message..."
                style={testTextAreaStyle}
                rows={3}
              />
              <button
                onClick={handleTest}
                disabled={isTesting || !testPrompt.trim()}
                style={{
                  ...testButtonStyle,
                  opacity: (isTesting || !testPrompt.trim()) ? 0.4 : 1
                }}
              >
                {isTesting ? 'Thinking...' : 'Test Agent'}
              </button>
            </div>
          </div>
        )}

        {activeTab === 'output' && <ResultsTab localData={localData} />}
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
      `}</style>
    </div>
  );
}

const sidebarStyle: React.CSSProperties = {
  width: '380px', backgroundColor: '#ffffff',
  color: '#1e293b', borderLeft: '1px solid #e2e8f0',
  display: 'flex', flexDirection: 'column',
  height: '100%', flexShrink: 0,
  overflow: 'hidden'
};

const headerStyle: React.CSSProperties = { padding: '20px 24px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' };
const titleStyle: React.CSSProperties = { margin: 0, fontSize: '16px', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.02em' };
const idStyle: React.CSSProperties = { fontSize: '9px', color: '#94a3b8', fontFamily: 'monospace', marginTop: '4px', textTransform: 'uppercase' };
const closeButtonStyle: React.CSSProperties = { padding: '8px', borderRadius: '10px', border: 'none', backgroundColor: '#f1f5f9', cursor: 'pointer', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' };
const tabsContainerStyle: React.CSSProperties = { display: 'flex', padding: '4px', gap: '4px', backgroundColor: '#f1f5f9', margin: '16px 20px', borderRadius: '12px' };
const contentStyle: React.CSSProperties = { flex: 1, overflowY: 'auto', padding: '0 20px 20px 20px' };
const playgroundResultStyle: React.CSSProperties = { flex: 1, backgroundColor: '#ffffff', borderRadius: '12px', padding: '16px', border: '1px solid #e2e8f0', overflowY: 'auto', fontSize: '12px', color: '#334155' };
const responseHeaderStyle: React.CSSProperties = { color: '#3b82f6', fontWeight: '800', fontSize: '9px', textTransform: 'uppercase', marginBottom: '8px' };
const emptyPlaygroundStyle: React.CSSProperties = { color: '#94a3b8', textAlign: 'center', marginTop: '40px' };
const testTextAreaStyle: React.CSSProperties = { width: '100%', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '13px', resize: 'none', outline: 'none', backgroundColor: '#ffffff' };
const testButtonStyle: React.CSSProperties = { padding: '10px', backgroundColor: '#0f172a', color: '#ffffff', border: 'none', borderRadius: '10px', fontWeight: '700', fontSize: '12px', cursor: 'pointer', transition: 'all 0.2s' };
