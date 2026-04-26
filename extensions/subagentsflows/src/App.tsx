import { useState, useEffect, useCallback, useMemo } from 'react'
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
import { ConditionNode } from './nodes/ConditionNode'
import { ConditionalAgentNode } from './nodes/ConditionalAgentNode'
import { NodeSidebar } from './components/NodeSidebar'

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

  const nodeTypes = useMemo(() => ({
    agent: AgentNode,
    fork: ForkNode,
    join: JoinNode,
    condition: ConditionNode,
    conditionalAgent: ConditionalAgentNode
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
        const jsonFiles = (res.result as string[]).filter(f => f.endsWith('.json'));
        setFlows(jsonFiles);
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
    
    const initialNodes = [{ id: 'start-1', type: 'input', position: { x: 250, y: 50 }, data: { label: 'Start Flow' } }];
    try {
      await callApi('filesystem.write', { 
        path: finalName, 
        content: JSON.stringify({ nodes: initialNodes, edges: [] }, null, 2) 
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
      condition: 'Condition',
      conditionalAgent: 'Router Agent'
    }
    const newNode: Node = {
      id,
      type,
      position: { x: Math.random() * 400, y: Math.random() * 300 + 100 },
      data: { 
        label: labels[type] || type,
        ...(type === 'conditionalAgent' ? { 
          options: 'Support, Technical, Billing',
          instructions: 'Analyze the request and decide which department should handle it. Return ONLY the name of the department.'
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
        content: JSON.stringify({ nodes: cleanNodes, edges }, null, 2) 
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
    if (isRunning) return;
    setIsRunning(true);

    try {
      // 1. Reset status for all nodes
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, status: 'idle', output: null } })));

      // 2. Identify start nodes (nodes with type 'input' OR agents with no incoming edges)
      const targetIds = new Set(edges.map(e => e.target));
      const rootNodes = nodes.filter(n => !targetIds.has(n.id));

      if (rootNodes.length === 0 && nodes.length > 0) {
        // Fallback for circular or disconnected graphs
        rootNodes.push(nodes[0]);
      }

      // 3. Execution state
      const executedIds = new Set<string>();
      const nodeOutputs = new Map<string, string>();
      
      const executeNode = async (nodeId: string) => {
        if (executedIds.has(nodeId)) return;
        
        const node = nodes.find(n => n.id === nodeId);
        if (!node) return;

        // Collect inputs from all incoming edges
        const incomingEdges = edges.filter(e => e.target === nodeId);
        const inputs = incomingEdges
          .map(e => nodeOutputs.get(e.source))
          .filter(val => val !== undefined && val !== null && val !== "")
          .join("\n\n---\n\n");

        if (node.type === 'agent') {
          // Mark as running
          setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'running' } } : n));

          try {
            const messages = [
              { 
                role: 'system', 
                content: `Role: ${node.data.role}. Instructions: ${node.data.instructions}` 
              },
              { 
                role: 'user', 
                content: inputs || "Start processing." 
              }
            ];

            const res = await callApi('llm.chat', { messages });
            const output = res.result?.text || "No output generated.";
            
            nodeOutputs.set(nodeId, output);
            executedIds.add(nodeId);

            // Mark as completed
            setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'completed', output } } : n));

          } catch (error) {
            setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'error' } } : n));
            console.error(`Error executing node ${nodeId}:`, error);
            return; // Stop branch on error
          }
        } else if (node.type === 'fork') {
          setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'completed' } } : n));
          nodeOutputs.set(nodeId, inputs || "");
          executedIds.add(nodeId);

          const nextEdges = edges.filter(e => e.source === nodeId);
          for (const edge of nextEdges) {
            await new Promise(r => setTimeout(r, 300));
            await executeNode(edge.target);
          }
        } else if (node.type === 'join') {
          const incomingEdges = edges.filter(e => e.target === nodeId);
          const allInputs = incomingEdges
            .map(e => nodeOutputs.get(e.source))
            .filter(val => val !== undefined && val !== null)
            .join("\n---\n");

          setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'completed' } } : n));
          nodeOutputs.set(nodeId, allInputs);
          executedIds.add(nodeId);

          const nextEdges = edges.filter(e => e.source === nodeId);
          for (const edge of nextEdges) {
            await new Promise(r => setTimeout(r, 300));
            await executeNode(edge.target);
          }
        } else if (node.type === 'condition') {
          const isTrue = /^(yes|true|1|si)$/i.test(inputs.trim());
          const output = isTrue ? "TRUE" : "FALSE";

          setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'completed', output } } : n));
          nodeOutputs.set(nodeId, output);
          executedIds.add(nodeId);

          const nextEdges = edges.filter(e => e.source === nodeId);
          const targetEdge = nextEdges.find(e => e.sourceHandle === (isTrue ? 'true' : 'false')) || nextEdges[0];
          if (targetEdge) {
            await new Promise(r => setTimeout(r, 300));
            await executeNode(targetEdge.target);
          }
        } else if (node.type === 'conditionalAgent') {
          // LLM-based routing
          setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'running' } } : n));
          
          try {
            const options = typeof node.data.options === 'string' 
              ? node.data.options.split(',').map((s: string) => s.trim()) 
              : [];
            
            const messages = [
              { 
                role: 'system', 
                content: `
                  Instructions: ${node.data.instructions}
                  You MUST choose exactly one of these options: ${options.join(', ')}.
                  Return ONLY the option name as plain text. No explanations.
                ` 
              },
              { 
                role: 'user', 
                content: inputs || "Analyze and route this." 
              }
            ];

            const res = await callApi('llm.chat', { messages });
            let output = (res.result?.text || "").trim();
            
            // Basic validation to match one of the handles
            const matchedOption = options.find((opt: string) => 
              output.toLowerCase().includes(opt.toLowerCase())
            ) || options[0];

            nodeOutputs.set(nodeId, matchedOption);
            executedIds.add(nodeId);

            // Mark as completed
            setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'completed', output: matchedOption } } : n));

            const nextEdges = edges.filter(e => e.source === nodeId);
            const targetEdge = nextEdges.find(e => e.sourceHandle === matchedOption) || nextEdges[0];
            
            if (targetEdge) {
              await new Promise(r => setTimeout(r, 300));
              await executeNode(targetEdge.target);
            }

          } catch (error) {
            setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'error' } } : n));
            console.error(`Error executing routing agent ${nodeId}:`, error);
            return;
          }
        } else {
          const output = node.data.label || "";
          nodeOutputs.set(nodeId, output);
          executedIds.add(nodeId);

          const nextEdges = edges.filter(e => e.source === nodeId);
          for (const edge of nextEdges) {
            await new Promise(r => setTimeout(r, 300));
            await executeNode(edge.target);
          }
        }

      };

      // Start execution from root nodes
      for (const root of rootNodes) {
        await executeNode(root.id);
      }

    } catch (e) {
      console.error("Flow execution error:", e);
    } finally {
      setIsRunning(false);
    }
  }, [nodes, edges, isRunning, callApi, setNodes]);

  const onNodeClick = (_: any, node: Node) => {
    setSelectedNodeId(node.id)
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

  const handleTestAgent = async (id: string, config: any) => {
    const node = nodes.find(n => n.id === id);
    if (!node) return;

    const messages = [
      { role: 'system', content: `You are an agent with the role: ${node.data.role}. Instructions: ${node.data.instructions}` },
      { role: 'user', content: config.prompt }
    ];

    try {
      const res = await callApi('llm.chat', { messages });
      if (res.result && res.result.text) {
        return res.result.text;
      }
      return "No response from agent.";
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
    <div style={{ width: '100vw', height: '100vh', background: '#f8fafc', position: 'relative', overflow: 'hidden' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onPaneClick={() => { setSelectedNodeId(null); setSelectedEdgeId(null); }}
        fitView
        style={{ width: '100%', height: '100%' }}
      >
        <Background color="#e2e8f0" gap={20} variant="dots" />
        <Controls />
        <MiniMap />
        
        <Panel position="top-right" style={{ display: 'flex', gap: '10px', padding: '10px', backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(8px)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', borderRadius: '16px', border: '1px solid #e2e8f0', zIndex: 10 }}>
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
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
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
          <button onClick={addAgent} className="action-btn add">
            <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span>Add Agent</span>
          </button>
          <button onClick={() => addNode('fork')} className="action-btn-small" title="Add Fork" style={{ borderColor: '#8b5cf6', color: '#8b5cf6' }}>
            <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          </button>
          <button onClick={() => addNode('join')} className="action-btn-small" title="Add Join" style={{ borderColor: '#059669', color: '#059669' }}>
            <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </button>
          <button onClick={() => addNode('condition')} className="action-btn-small" title="Add Condition" style={{ borderColor: '#f59e0b', color: '#f59e0b' }}>
            <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
            </svg>
          </button>
          <button onClick={() => addNode('conditionalAgent')} className="action-btn-small" title="Add Router Agent" style={{ borderColor: '#ec4899', color: '#ec4899' }}>
            <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </button>
          <button onClick={saveFlow} className="action-btn save">
            <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            <span>Save Flow</span>
          </button>
          <button 
            onClick={runFlow} 
            disabled={isRunning}
            className={`action-btn run ${isRunning ? 'running' : ''}`}
          >
            <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{isRunning ? 'Running...' : 'Run Flow'}</span>
          </button>
        </Panel>
      </ReactFlow>

      {selectedNode && (
        <NodeSidebar 
          node={selectedNode} 
          onUpdate={updateNodeData} 
          onClose={() => setSelectedNodeId(null)} 
          onTestAgent={handleTestAgent}
        />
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
      `}</style>
    </div>
  )
}
