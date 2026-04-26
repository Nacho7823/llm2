import React, { useState, useEffect } from 'react';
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
  const [testResult, setTestResult] = useState<string | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [localData, setLocalData] = useState<any>(null);

  // Sync local state when node changes
  useEffect(() => {
    if (node) {
      setLocalData(node.data);
      // Only reset test if node ID changes
      setTestResult(null);
      setTestPrompt('');
    } else {
      setLocalData(null);
    }
  }, [node?.id]);

  if (!node || !localData) return null;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const updatedData = { ...localData, [name]: value };
    setLocalData(updatedData);
    onUpdate(node.id, updatedData);
  };

  const handleTest = async () => {
    if (!testPrompt.trim() || !onTestAgent) return;
    setIsTesting(true);
    setTestResult(null);
    try {
      const result = await onTestAgent(node.id, { prompt: testPrompt });
      setTestResult(result);
    } catch (err) {
      setTestResult('Error: Failed to execute test');
    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div 
      className="node-sidebar"
      style={{
        position: 'absolute',
        right: 0,
        top: 0,
        bottom: 0,
        width: '420px',
        backgroundColor: '#0f172a',
        color: '#f8fafc',
        borderLeft: '1px solid #1e293b',
        boxShadow: '-10px 0 30px -5px rgba(0, 0, 0, 0.3)',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        pointerEvents: 'all'
      }}
    >
      {/* Header */}
      <div style={{ padding: '24px', borderBottom: '1px solid #1e293b', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(30, 41, 59, 0.5)' }}>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0, fontSize: '18px', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.02em' }}>
            Node Config
          </h2>
          <div style={{ fontSize: '10px', color: '#64748b', fontFamily: 'monospace', marginTop: '6px', backgroundColor: '#1e293b', padding: '2px 6px', borderRadius: '4px', display: 'inline-block' }}>
            {node.id}
          </div>
        </div>
        <button 
          onClick={onClose}
          style={{ 
            padding: '10px', 
            borderRadius: '12px', 
            border: 'none', 
            backgroundColor: '#1e293b', 
            cursor: 'pointer',
            color: '#94a3b8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#334155')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#1e293b')}
        >
          <svg style={{ width: '20px', height: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', padding: '6px', gap: '6px', backgroundColor: 'rgba(15, 23, 42, 0.8)', margin: '16px 24px', borderRadius: '14px', border: '1px solid #1e293b' }}>
        <button
          onClick={() => setActiveTab('config')}
          style={{
            flex: 1,
            padding: '10px',
            border: 'none',
            borderRadius: '10px',
            backgroundColor: activeTab === 'config' ? '#3b82f6' : 'transparent',
            fontSize: '11px',
            fontWeight: '800',
            color: activeTab === 'config' ? '#ffffff' : '#94a3b8',
            cursor: 'pointer',
            transition: 'all 0.2s',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}
        >
          Settings
        </button>
        {(node.type === 'agent' || node.type === 'conditionalAgent') && (
          <button
            onClick={() => setActiveTab('test')}
            style={{
              flex: 1,
              padding: '10px',
              border: 'none',
              borderRadius: '10px',
              backgroundColor: activeTab === 'test' ? '#3b82f6' : 'transparent',
              fontSize: '11px',
              fontWeight: '800',
              color: activeTab === 'test' ? '#ffffff' : '#94a3b8',
              cursor: 'pointer',
              transition: 'all 0.2s',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}
          >
            Playground
          </button>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px 24px 24px' }}>
        {activeTab === 'config' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #334155' }}>
              <label style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Display Name</label>
              <input
                type="text"
                name="label"
                value={localData.label || ''}
                onChange={handleInputChange}
                style={{
                  padding: '12px 16px',
                  borderRadius: '10px',
                  border: '1px solid #334155',
                  fontSize: '14px',
                  outline: 'none',
                  backgroundColor: '#0f172a',
                  color: '#f8fafc',
                  transition: 'border-color 0.2s'
                }}
                onFocus={(e) => (e.target.style.borderColor = '#3b82f6')}
                onBlur={(e) => (e.target.style.borderColor = '#334155')}
              />
            </div>

            {node.type === 'agent' && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #334155' }}>
                  <label style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Agent Role</label>
                  <input
                    type="text"
                    name="role"
                    value={localData.role || ''}
                    onChange={handleInputChange}
                    style={{
                      padding: '12px 16px',
                      borderRadius: '10px',
                      border: '1px solid #334155',
                      fontSize: '14px',
                      outline: 'none',
                      backgroundColor: '#0f172a',
                      color: '#f8fafc'
                    }}
                    placeholder="e.g. Code Reviewer"
                  />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #334155' }}>
                  <label style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>System Instructions</label>
                  <textarea
                    name="instructions"
                    value={localData.instructions || ''}
                    onChange={handleInputChange}
                    rows={12}
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      border: '1px solid #334155',
                      fontSize: '13px',
                      fontFamily: '"Fira Code", "JetBrains Mono", monospace',
                      outline: 'none',
                      backgroundColor: '#0f172a',
                      color: '#10b981',
                      lineHeight: '1.6',
                      resize: 'none'
                    }}
                    placeholder="Detailed instructions for the agent..."
                  />
                </div>
              </>
            )}

            {node.type === 'conditionalAgent' && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #334155' }}>
                  <label style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Route Options (comma separated)</label>
                  <input
                    type="text"
                    name="options"
                    value={localData.options || ''}
                    onChange={handleInputChange}
                    style={{
                      padding: '12px 16px',
                      borderRadius: '10px',
                      border: '1px solid #334155',
                      fontSize: '14px',
                      outline: 'none',
                      backgroundColor: '#0f172a',
                      color: '#f8fafc'
                    }}
                    placeholder="e.g. Support, Billing, Technical"
                  />
                  <div style={{ fontSize: '10px', color: '#64748b', fontStyle: 'italic' }}>
                    These names will be used as the IDs for the output handles.
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #334155' }}>
                  <label style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Routing Instructions</label>
                  <textarea
                    name="instructions"
                    value={localData.instructions || ''}
                    onChange={handleInputChange}
                    rows={8}
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      border: '1px solid #334155',
                      fontSize: '13px',
                      fontFamily: '"Fira Code", "JetBrains Mono", monospace',
                      outline: 'none',
                      backgroundColor: '#0f172a',
                      color: '#ec4899',
                      lineHeight: '1.6',
                      resize: 'none'
                    }}
                    placeholder="Tell the agent how to decide between routes..."
                  />
                </div>
              </>
            )}

            {node.type === 'fork' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #8b5cf644' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#8b5cf6' }}>
                  <svg style={{ width: '20px', height: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                  </svg>
                  <span style={{ fontWeight: '800', fontSize: '12px', textTransform: 'uppercase' }}>Fork Node</span>
                </div>
                <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: '1.6' }}>
                  This node duplicates the input and sends it to both output branches. No configuration needed.
                </div>
              </div>
            )}

            {node.type === 'join' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #05966944' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#059669' }}>
                  <svg style={{ width: '20px', height: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                  <span style={{ fontWeight: '800', fontSize: '12px', textTransform: 'uppercase' }}>Join Node</span>
                </div>
                <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: '1.6' }}>
                  This node combines two inputs into one output. It will concatenate results from two upstream nodes with a separator.
                </div>
              </div>
            )}

            {node.type === 'condition' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', backgroundColor: '#1e293b', padding: '20px', borderRadius: '16px', border: '1px solid #f59e0b44' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#f59e0b' }}>
                  <svg style={{ width: '20px', height: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
                  </svg>
                  <span style={{ fontWeight: '800', fontSize: '12px', textTransform: 'uppercase' }}>Condition Node</span>
                </div>
                <div style={{ fontSize: '12px', color: '#94a3b8', lineHeight: '1.6' }}>
                  Routes the input to the <span style={{ color: '#10b981', fontWeight: '800' }}>TRUE</span> branch if the input matches "yes", "true", "1", or "si". Otherwise routes to the <span style={{ color: '#ef4444', fontWeight: '800' }}>FALSE</span> branch.
                </div>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '20px' }}>
            <div style={{ 
              flex: 1, 
              backgroundColor: '#0f172a', 
              borderRadius: '16px', 
              padding: '20px',
              border: '1px solid #1e293b',
              overflowY: 'auto',
              fontSize: '13px',
              lineHeight: '1.6',
              color: '#cbd5e1'
            }}>
              {testResult ? (
                <div style={{ whiteSpace: 'pre-wrap' }}>
                  <div style={{ color: '#3b82f6', fontWeight: '800', fontSize: '10px', textTransform: 'uppercase', marginBottom: '8px' }}>Response</div>
                  {testResult}
                </div>
              ) : (
                <div style={{ color: '#475569', fontStyle: 'italic', textAlign: 'center', marginTop: '60px' }}>
                  <svg style={{ width: '48px', height: '48px', margin: '0 auto 16px', opacity: 0.2 }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                  Send a message to test the agent's response.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '12px', backgroundColor: '#1e293b', borderRadius: '20px', border: '1px solid #334155' }}>
              <textarea
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                placeholder="Message agent..."
                style={{ 
                  width: '100%', 
                  padding: '12px 16px', 
                  borderRadius: '12px', 
                  border: '1px solid #334155', 
                  fontSize: '14px',
                  resize: 'none',
                  outline: 'none',
                  backgroundColor: '#0f172a',
                  color: '#ffffff'
                }}
                rows={3}
              />
              <button
                onClick={handleTest}
                disabled={isTesting || !testPrompt.trim()}
                style={{
                  padding: '12px',
                  backgroundColor: '#3b82f6',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: '800',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  opacity: (isTesting || !testPrompt.trim()) ? 0.4 : 1,
                  transition: 'all 0.2s',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {isTesting ? (
                  <>
                    <svg style={{ width: '16px', height: '16px', animation: 'spin 2s linear infinite' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                    </svg>
                    Thinking...
                  </>
                ) : 'Send Message'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: '24px', borderTop: '1px solid #1e293b', backgroundColor: 'rgba(15, 23, 42, 0.9)' }}>
        <button 
          onClick={onClose}
          style={{ 
            width: '100%', 
            padding: '14px', 
            backgroundColor: '#ffffff', 
            color: '#0f172a', 
            border: 'none', 
            borderRadius: '14px', 
            fontWeight: '800', 
            fontSize: '12px',
            textTransform: 'uppercase',
            cursor: 'pointer',
            transition: 'all 0.2s'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-1px)')}
          onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
        >
          Close Panel
        </button>
      </div>
    </div>
  );
}
