import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
  addEdge,
  useNodesState,
  useEdgesState,
  Panel
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import { AgentNode } from './nodes/AgentNode'
import { ForkNode } from './nodes/ForkNode'
import { JoinNode } from './nodes/JoinNode'
import { AnyJoinNode } from './nodes/AnyJoinNode'
import { ConditionNode } from './nodes/ConditionNode'
import { ConditionalAgentNode } from './nodes/ConditionalAgentNode'
import { ChatInputNode } from './nodes/ChatInputNode'
import { ChatOutputNode } from './nodes/ChatOutputNode'
import { NodeSidebar } from './components/NodeSidebar'
import { getInDegree, normalizeText } from './utils/flowUtils'
import { FlowOrchestrator, type ExecutionStatus } from './utils/FlowOrchestrator'

const EXTENSION_ID = 'subagentsflows';

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const [flows, setFlows] = useState<string[]>([])
  const [currentFlow, setCurrentFlow] = useState('flow.json')
  const [isAddPopupOpen, setIsAddPopupOpen] = useState(false)
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isPaused, setIsPaused] = useState(false)
  const orchestratorRef = useRef<FlowOrchestrator | null>(null)

  const nodeTypes = useMemo(() => ({
    agent: AgentNode,
    fork: ForkNode,
    join: JoinNode,
    anyJoin: AnyJoinNode,
    condition: ConditionNode,
    conditionalAgent: ConditionalAgentNode,
    chatInput: ChatInputNode,
    chatOutput: ChatOutputNode
  }), [])

  const callApi = useCallback(async (method: string, args: any) => {
    const response = await fetch(`/api/extensions/${EXTENSION_ID}/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method, args })
    });
    return response.json();
  }, []);

  const refreshFlows = useCallback(async () => {
    try {
      const res = await callApi('filesystem.list', { path: '.' });
      if (res.result) {
        const allJsonFiles = (res.result as string[]).filter(f => f.endsWith('.json'));
        
        const validFlows: string[] = [];
        for (const file of allJsonFiles) {
          try {
            const contentRes = await callApi('filesystem.read', { path: file });
            if (contentRes.result) {
              const data = JSON.parse(contentRes.result);
              if (data.flow === true) {
                validFlows.push(file);
              }
            }
          } catch (e) {
            console.warn(`Skipping unreadable/invalid flow: ${file}`);
          }
        }
        setFlows(validFlows);
      }
    } catch (e) {
      console.error("Error listing flows:", e);
    }
  }, [callApi]);

  const loadFlow = useCallback(async (name: string) => {
    try {
      const res = await callApi('filesystem.read', { path: name });
      if (res.result) {
        const flow = JSON.parse(res.result);
        setNodes(flow.nodes || []);
        setEdges(flow.edges || []);
        setCurrentFlow(name);
      }
    } catch (e) {
      console.error("Error loading flow:", e);
    }
  }, [callApi, setNodes, setEdges]);

  const createNewFlow = async () => {
    const name = prompt('Flow name (e.g. my-flow.json):');
    if (!name) return;
    const finalName = name.endsWith('.json') ? name : `${name}.json`;
    
    const initialNodes = [{ id: 'start-node', type: 'input', position: { x: 250, y: 50 }, data: { label: 'Start Flow' } }];
    try {
      await callApi('filesystem.write', { 
        path: finalName, 
        content: JSON.stringify({ flow: true, nodes: initialNodes, edges: [] }, null, 2) 
      });
      await refreshFlows();
      await loadFlow(finalName);
    } catch (e) {
      alert('Error creating flow');
    }
  };

  const deleteFlow = async () => {
    if (currentFlow === 'flow.json') {
      alert('Cannot delete the default flow.json');
      return;
    }
    
    const confirmed = window.confirm(`Are you sure you want to PERMANENTLY delete "${currentFlow}"? This action cannot be undone.`);
    if (!confirmed) return;
    
    try {
      // Validate filename to prevent path traversal
      if (currentFlow.includes('/') || currentFlow.includes('\\') || currentFlow.includes('..')) {
        throw new Error("Invalid flow name for deletion.");
      }

      await callApi('bash.exec', { command: `rm "${currentFlow}"` });
      await refreshFlows();
      await loadFlow('flow.json');
    } catch (e: any) {
      alert('Error deleting flow: ' + (e.message || 'Make sure bash.exec is supported'));
    }
  };

  // Load initial flow
  useEffect(() => {
    const init = async () => {
      await refreshFlows();
      await loadFlow('flow.json');
      setIsReady(true);
    };
    init();
  }, []); // Only on mount

  const onConnect = useCallback(
    (params: any) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges]
  )

  const onEdgeClick = useCallback(
    (_: any, edge: Edge) => {
      setSelectedEdgeId(edge.id)
      setSelectedNodeId(null)
    },
    []
  )

  const deleteSelectedEdge = useCallback(() => {
    if (!selectedEdgeId) return
    setEdges((eds) => eds.filter(e => e.id !== selectedEdgeId))
    setSelectedEdgeId(null)
  }, [selectedEdgeId, setEdges])

  const deleteSelectedNode = useCallback(() => {
    if (!selectedNodeId) return
    setNodes((nds) => nds.filter(n => n.id !== selectedNodeId))
    setEdges((eds) => eds.filter(e => e.source !== selectedNodeId && e.target !== selectedNodeId))
    setSelectedNodeId(null)
  }, [selectedNodeId, setNodes, setEdges])

  const addAgent = () => {
    const id = `agent-${Date.now()}`
    const newNode: Node = {
      id,
      type: 'agent',
      position: { x: Math.random() * 400, y: Math.random() * 300 + 100 },
      data: { 
        label: 'New Agent',
        role: 'General Assistant',
        instructions: ''
      },
    }
    setNodes((nds) => [...nds, newNode])
  }

  const addNode = (type: string) => {
    const id = `${type}-${Date.now()}`
    const labels: Record<string, string> = { 
      fork: 'Fork', 
      join: 'Join', 
      anyJoin: 'Any Join',
      condition: 'Condition',
      conditionalAgent: 'Router Agent',
      chatInput: 'Chat Input',
      chatOutput: 'Chat Output'
    }
    const newNode: Node = {
      id,
      type,
      position: { x: Math.random() * 400, y: Math.random() * 300 + 100 },
      data: { 
        label: labels[type] || type,
        ...(type === 'conditionalAgent' ? { 
          options: 'Auto, Camion',
          instructions: 'Analiza la solicitud. Si es un auto, describe su tamaño pequeño. Si es un camion, describe su gran tamaño y si tiene acoplado. \n\nFormato:\nDECISION: [opcion]\nMESSAGE: [descripcion]'
        } : {})
      }
    }
    setNodes((nds) => [...nds, newNode])
  }

  const saveFlow = async () => {
    try {
      // Clean selection state before saving
      const cleanNodes = nodes.map(n => ({ ...n, selected: false }));
      const res = await callApi('filesystem.write', { 
        path: currentFlow, 
        content: JSON.stringify({ flow: true, nodes: cleanNodes, edges }, null, 2) 
      });
      if (res.success) {
        alert('Workflow saved successfully!');
      } else {
        alert('Error saving: ' + (res.error || 'Server error'));
      }
    } catch (e) {
      alert('Network error while saving flow.');
    }
  }

const runFlow = useCallback(async () => {
    console.log("Starting flow execution...");
    if (isRunning) {
      console.log("Flow is already running, ignoring.");
      return;
    }
    setIsRunning(true);

    // Reset all node statuses
    setNodes(nds => nds.map(n => ({ 
      ...n, 
      data: { ...n.data, status: 'idle', output: null, lastDecision: null, rawResponse: null } 
    })));

    const orchestrator = new FlowOrchestrator(
      nodes,
      edges,
      callApi,
      {
        onNodeStatusChange: (nodeId, status) => {
          setNodes(nds => nds.map(n => 
            n.id === nodeId ? { ...n, data: { ...n.data, status } } : n
          ));
        },
        onNodeOutput: (nodeId, result) => {
          setNodes(nds => nds.map(n => 
            n.id === nodeId ? { 
              ...n, 
              data: { 
                ...n.data, 
                status: result.status,
                output: result.output || null,
                lastDecision: result.routingDecision || null,
                rawResponse: result.rawResponse || null
              } 
            } : n
          ));
        },
        onProgress: (message) => {
          console.log(`[Flow] ${message}`);
        }
      }
    );

    orchestratorRef.current = orchestrator;
    setIsPaused(false);

    try {
      await orchestrator.execute();
    } catch (e) {
      console.error("Flow execution error:", e);
    } finally {
      setIsRunning(false);
      setIsPaused(false);
      orchestratorRef.current = null;
    }
  }, [nodes, edges, isRunning, callApi, setNodes]);

  const togglePause = useCallback(() => {
    if (!orchestratorRef.current) return;
    if (isPaused) {
      orchestratorRef.current.resume();
      setIsPaused(false);
    } else {
      orchestratorRef.current.pause();
      setIsPaused(true);
    }
  }, [isPaused]);

  const stopFlow = useCallback(() => {
    if (!orchestratorRef.current) return;
    orchestratorRef.current.stop();
    setIsRunning(false);
    setIsPaused(false);
    orchestratorRef.current = null;
  }, []);

  const onNodeClick = (_: any, node: Node) => {
    setSelectedNodeId(node.id)
    setIsSidebarOpen(true)
  }

  const updateNodeData = useCallback((id: string, newData: any) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === id) {
          return { ...node, data: { ...node.data, ...newData } }
        }
        return node
      })
    )
  }, [setNodes])

  const handleTestAgent = async (id: string, config: any, onChunk?: (chunk: string) => void) => {
    const node = nodes.find(n => n.id === id);
    if (!node) return;

    const messages = [
      { role: 'system', content: `You are an agent with the role: ${node.data.role}. Instructions: ${node.data.instructions}` },
      { role: 'user', content: config.prompt }
    ];

    try {
      const response = await fetch('/api/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          model: 'default', 
          messages,
          stream: !!onChunk
        })
      });

      if (!onChunk) {
        const data = await response.json();
        return data.choices?.[0]?.message?.content || "No response.";
      }

      // Streaming mode
      if (!response.body) throw new Error("No response body");
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let fullText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const data = line.replace(/^data: /, '').trim();
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || '';
            if (content) {
              fullText += content;
              onChunk(fullText);
            }
          } catch (e) { /* partial chunk */ }
        }
      }
      return fullText;
    } catch (e) {
      console.error("Test agent error:", e);
      return "Error: Failed to get response.";
    }
  };

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  )

  if (!isReady) return <div style={{ padding: '20px', color: '#64748b' }}>Loading workflow...</div>;

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', background: '#f8fafc', overflow: 'hidden' }}>
      <div style={{ flex: 1, position: 'relative' }}>
        <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={() => { setSelectedNodeId(null); setSelectedEdgeId(null); setIsAddPopupOpen(false); }}
        fitView
        style={{ width: '100%', height: '100%' }}
      >
        <Background color="#e2e8f0" gap={20} variant="dots" />
        <Controls />
        <MiniMap />
        
        <Panel position="bottom-center" style={{ display: 'flex', gap: '10px', padding: '10px', backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(8px)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', borderRadius: '16px', border: '1px solid #e2e8f0', zIndex: 10, marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingRight: '8px', borderRight: '1px solid #e2e8f0', marginRight: '8px' }}>
            <select 
              value={currentFlow} 
              onChange={(e) => loadFlow(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                fontSize: '12px',
                fontWeight: '600',
                backgroundColor: '#f8fafc',
                cursor: 'pointer',
                outline: 'none'
              }}
            >
              {flows.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <button onClick={createNewFlow} className="action-btn-small" title="New Flow">
              <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </button>
            <button onClick={deleteFlow} className="action-btn-small delete" title="Delete Flow">
              <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
          <button
            onClick={deleteSelectedEdge}
            disabled={!selectedEdgeId}
            className="action-btn-small"
            title="Delete Edge"
            style={{
              borderColor: selectedEdgeId ? '#ef4444' : '#e2e8f0',
              color: selectedEdgeId ? '#ef4444' : '#94a3b8',
              cursor: selectedEdgeId ? 'pointer' : 'not-allowed'
            }}
          >
            <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          <button
            onClick={deleteSelectedNode}
            disabled={!selectedNodeId}
            className="action-btn-small"
            title="Delete Node"
            style={{
              borderColor: selectedNodeId ? '#ef4444' : '#e2e8f0',
              color: selectedNodeId ? '#ef4444' : '#94a3b8',
              cursor: selectedNodeId ? 'pointer' : 'not-allowed'
            }}
          >
            <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
          <div style={{ position: 'relative' }}>
            <button 
              onClick={() => setIsAddPopupOpen(!isAddPopupOpen)} 
              className={`action-btn add ${isAddPopupOpen ? 'active' : ''}`}
            >
              <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              <span>Add Node</span>
            </button>

            {isAddPopupOpen && (
              <div style={{
                position: 'absolute',
                bottom: 'calc(100% + 8px)',
                right: 0,
                width: '160px',
                backgroundColor: '#ffffff',
                borderRadius: '12px',
                boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
                border: '1px solid #e2e8f0',
                padding: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
                zIndex: 100
              }}>
                <button onClick={() => { addAgent(); setIsAddPopupOpen(false); }} className="popup-btn">
                  Agent
                </button>
                <button onClick={() => { addNode('conditionalAgent'); setIsAddPopupOpen(false); }} className="popup-btn" style={{ color: '#ec4899' }}>
                  Router Agent
                </button>
                <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '4px 0' }} />
                <button onClick={() => { addNode('fork'); setIsAddPopupOpen(false); }} className="popup-btn" style={{ color: '#8b5cf6' }}>
                  Fork
                </button>
                <button onClick={() => { addNode('join'); setIsAddPopupOpen(false); }} className="popup-btn" style={{ color: '#059669' }}>
                  Join
                </button>
                <button onClick={() => { addNode('anyJoin'); setIsAddPopupOpen(false); }} className="popup-btn" style={{ color: '#0ea5e9' }}>
                  Any Join
                </button>
                <button onClick={() => { addNode('condition'); setIsAddPopupOpen(false); }} className="popup-btn" style={{ color: '#f59e0b' }}>
                  Condition
                </button>
                <div style={{ height: '1px', backgroundColor: '#f1f5f9', margin: '4px 0' }} />
                <button onClick={() => { addNode('chatInput'); setIsAddPopupOpen(false); }} className="popup-btn" style={{ color: '#3b82f6' }}>
                  Chat Input
                </button>
                <button onClick={() => { addNode('chatOutput'); setIsAddPopupOpen(false); }} className="popup-btn" style={{ color: '#10b981' }}>
                  Chat Output
                </button>
              </div>
            )}
          </div>
          <button onClick={saveFlow} className="action-btn save">
            <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            <span>Save Flow</span>
          </button>
          {isRunning ? (
            <div style={{ display: 'flex', gap: '8px' }}>
              <button 
                onClick={togglePause} 
                className="action-btn pause"
                style={{ backgroundColor: isPaused ? '#f59e0b' : '#94a3b8', color: '#ffffff' }}
              >
                {isPaused ? (
                  <svg style={{ width: '18px', height: '18px' }} fill="currentColor" viewBox="0 0 24 24">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                ) : (
                  <svg style={{ width: '18px', height: '18px' }} fill="currentColor" viewBox="0 0 24 24">
                    <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                  </svg>
                )}
                <span>{isPaused ? 'Resume' : 'Pause'}</span>
              </button>
              <button 
                onClick={stopFlow} 
                className="action-btn stop"
                style={{ backgroundColor: '#ef4444', color: '#ffffff' }}
              >
                <svg style={{ width: '18px', height: '18px' }} fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 6h12v12H6z" />
                </svg>
                <span>Stop</span>
              </button>
            </div>
          ) : (
            <button 
              onClick={runFlow} 
              className="action-btn run"
            >
              <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Run Flow</span>
            </button>
          )}
        </Panel>
      </ReactFlow>
      </div>

      {isSidebarOpen && (
        <NodeSidebar 
          node={selectedNode} 
          onUpdate={updateNodeData} 
          onClose={() => setIsSidebarOpen(false)} 
          onTestAgent={handleTestAgent}
        />
      )}

      {!isSidebarOpen && (
        <div style={{ width: '48px', borderLeft: '1px solid #e2e8f0', backgroundColor: '#ffffff', display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: '16px', zIndex: 10 }}>
           <button onClick={() => setIsSidebarOpen(true)} className="action-btn-small" title="Expand Sidebar">
             <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
             </svg>
           </button>
        </div>
      )}

      <style>{`
        .action-btn-small {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          background-color: #ffffff;
          color: #64748b;
          cursor: pointer;
          transition: all 0.2s;
        }
        .action-btn-small:hover {
          background-color: #f8fafc;
          color: #3b82f6;
          border-color: #cbd5e1;
        }
        .action-btn-small.delete:hover {
          color: #ef4444;
          background-color: #fef2f2;
        }
        .action-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 20px;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 800;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          border: none;
          pointer-events: all;
        }
        .action-btn.add {
          background-color: #ffffff;
          color: #1e293b;
          border: 1px solid #e2e8f0;
        }
        .action-btn.add:hover {
          background-color: #f8fafc;
          border-color: #cbd5e1;
        }
        .action-btn.save {
          background-color: #ffffff;
          color: #1e293b;
          border: 1px solid #e2e8f0;
        }
        .action-btn.save:hover {
          background-color: #f8fafc;
          border-color: #cbd5e1;
        }
        .action-btn.run {
          background-color: #3b82f6;
          color: #ffffff;
        }
        .action-btn.run:hover:not(:disabled) {
          background-color: #2563eb;
          transform: translateY(-1px);
        }
        .action-btn.run.running {
          background-color: #94a3b8;
          cursor: not-allowed;
        }
        .action-btn:active {
          transform: scale(0.95);
        }
        .popup-btn {
          display: flex;
          align-items: center;
          width: 100%;
          padding: 8px 12px;
          border-radius: 6px;
          border: none;
          background-color: transparent;
          color: #334155;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          text-align: left;
          transition: background-color 0.15s;
        }
        .popup-btn:hover {
          background-color: #f1f5f9;
        }
      `}</style>
    </div>
  )
}
