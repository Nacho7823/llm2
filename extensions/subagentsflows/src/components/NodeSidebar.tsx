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
    // Debounced or immediate update to graph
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
        width: '400px',
        backgroundColor: '#ffffff',
        borderLeft: '1px solid #e2e8f0',
        boxShadow: '-10px 0 15px -3px rgba(0, 0, 0, 0.1)',
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        pointerEvents: 'all'
      }}
    >
      {/* Header */}
      <div style={{ padding: '20px', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0, fontSize: '16px', fontWeight: '800', color: '#0f172a' }}>
            Node Configuration
          </h2>
          <div style={{ fontSize: '11px', color: '#94a3b8', fontFamily: 'monospace', marginTop: '4px' }}>
            ID: {node.id}
          </div>
        </div>
        <button 
          onClick={onClose}
          style={{ 
            padding: '8px', 
            borderRadius: '8px', 
            border: 'none', 
            backgroundColor: '#f1f5f9', 
            cursor: 'pointer',
            color: '#64748b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <svg style={{ width: '20px', height: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid #f1f5f9', backgroundColor: '#f8fafc' }}>
        <button 
          onClick={() => setActiveTab('config')}
          style={{ 
            flex: 1, 
            padding: '12px', 
            border: 'none', 
            backgroundColor: activeTab === 'config' ? '#ffffff' : 'transparent',
            borderBottom: activeTab === 'config' ? '2px solid #3b82f6' : 'none',
            fontSize: '12px',
            fontWeight: '700',
            color: activeTab === 'config' ? '#3b82f6' : '#64748b',
            cursor: 'pointer'
          }}
        >
          SETTINGS
        </button>
        <button 
          onClick={() => setActiveTab('test')}
          style={{ 
            flex: 1, 
            padding: '12px', 
            border: 'none', 
            backgroundColor: activeTab === 'test' ? '#ffffff' : 'transparent',
            borderBottom: activeTab === 'test' ? '2px solid #3b82f6' : 'none',
            fontSize: '12px',
            fontWeight: '700',
            color: activeTab === 'test' ? '#3b82f6' : '#64748b',
            cursor: 'pointer'
          }}
        >
          PLAYGROUND
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
        {activeTab === 'config' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Display Name</label>
              <input
                type="text"
                name="label"
                value={localData.label || ''}
                onChange={handleInputChange}
                style={{ 
                  padding: '10px 14px', 
                  borderRadius: '10px', 
                  border: '1px solid #e2e8f0', 
                  fontSize: '14px',
                  outline: 'none',
                  backgroundColor: '#f8fafc'
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>Agent Role</label>
              <input
                type="text"
                name="role"
                value={localData.role || ''}
                onChange={handleInputChange}
                style={{ 
                  padding: '10px 14px', 
                  borderRadius: '10px', 
                  border: '1px solid #e2e8f0', 
                  fontSize: '14px',
                  outline: 'none',
                  backgroundColor: '#f8fafc'
                }}
                placeholder="e.g. Code Reviewer"
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '11px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase' }}>System Instructions</label>
              <textarea
                name="instructions"
                value={localData.instructions || ''}
                onChange={handleInputChange}
                rows={12}
                style={{ 
                  padding: '14px', 
                  borderRadius: '10px', 
                  border: '1px solid #e2e8f0', 
                  fontSize: '13px',
                  fontFamily: 'monospace',
                  outline: 'none',
                  backgroundColor: '#0f172a',
                  color: '#e2e8f0',
                  lineHeight: '1.6',
                  resize: 'none'
                }}
                placeholder="Detailed instructions for the agent..."
              />
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '20px' }}>
            <div style={{ 
              flex: 1, 
              backgroundColor: '#f1f5f9', 
              borderRadius: '12px', 
              padding: '16px',
              border: '1px solid #e2e8f0',
              overflowY: 'auto',
              fontSize: '13px',
              lineHeight: '1.5'
            }}>
              {testResult ? (
                <div style={{ color: '#1e293b' }}>{testResult}</div>
              ) : (
                <div style={{ color: '#94a3b8', fontStyle: 'italic', textAlign: 'center', marginTop: '40px' }}>
                  Send a message to test the agent's response based on your configuration.
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <textarea
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                placeholder="Ask something..."
                style={{ 
                  width: '100%', 
                  padding: '12px', 
                  borderRadius: '10px', 
                  border: '1px solid #e2e8f0', 
                  fontSize: '13px',
                  resize: 'none',
                  outline: 'none'
                }}
                rows={4}
              />
              <button
                onClick={handleTest}
                disabled={isTesting || !testPrompt.trim()}
                style={{
                  padding: '12px',
                  backgroundColor: '#3b82f6',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '10px',
                  fontWeight: '700',
                  cursor: 'pointer',
                  opacity: (isTesting || !testPrompt.trim()) ? 0.6 : 1,
                  transition: 'background-color 0.2s'
                }}
              >
                {isTesting ? 'Thinking...' : 'Run Test'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={{ padding: '20px', borderTop: '1px solid #f1f5f9', backgroundColor: '#f8fafc' }}>
        <button 
          onClick={onClose}
          style={{ 
            width: '100%', 
            padding: '12px', 
            backgroundColor: '#0f172a', 
            color: '#ffffff', 
            border: 'none', 
            borderRadius: '10px', 
            fontWeight: '700', 
            cursor: 'pointer' 
          }}
        >
          Close Sidebar
        </button>
      </div>
    </div>
  );
}
