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
import { NodeSidebar } from './components/NodeSidebar'

const EXTENSION_ID = 'subagentsflows';

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState([])
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [isRunning, setIsRunning] = useState(false)

  const nodeTypes = useMemo(() => ({
    agent: AgentNode
  }), [])

  const callApi = useCallback(async (method: string, args: any) => {
    const response = await fetch(`/api/extensions/${EXTENSION_ID}/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method, args })
    });
    return response.json();
  }, []);

  const runFlow = useCallback(async () => {
    if (isRunning) return;
    setIsRunning(true);

    try {
      // 1. Reset status
      setNodes(nds => nds.map(n => ({ ...n, data: { ...n.data, status: 'idle', output: null } })));

      // 2. Find root nodes (no incoming edges)
      const targetIds = new Set(edges.map(e => e.target));
      const rootNodes = nodes.filter(n => n.type === 'agent' && !targetIds.has(n.id));

      if (rootNodes.length === 0 && nodes.some(n => n.type === 'agent')) {
        // If there's a loop or something, just start with the first agent
        const firstAgent = nodes.find(n => n.type === 'agent');
        if (firstAgent) rootNodes.push(firstAgent);
      }

      // Helper to execute node and its children
      const executedIds = new Set<string>();
      
      const executeNode = async (nodeId: string, input: string = "") => {
        if (executedIds.has(nodeId)) return;
        executedIds.add(nodeId);

        const node = nodes.find(n => n.id === nodeId);
        if (!node || node.type !== 'agent') return;

        // Set running
        setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'running' } } : n));

        try {
          const messages = [
            { 
              role: 'system', 
              content: `Role: ${node.data.role}. Instructions: ${node.data.instructions}` 
            },
            { 
              role: 'user', 
              content: input || "Start processing." 
            }
          ];

          const res = await callApi('llm.chat', { messages });
          const output = res.result?.text || "No output generated.";

          // Set completed
          setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'completed', output } } : n));

          // Find next nodes
          const nextEdges = edges.filter(e => e.source === nodeId);
          for (const edge of nextEdges) {
            await executeNode(edge.target, output);
          }
        } catch (error) {
          setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'error' } } : n));
          console.error(`Error executing node ${nodeId}:`, error);
        }
      };

      for (const root of rootNodes) {
        await executeNode(root.id);
      }

    } catch (e) {
      console.error("Flow execution error:", e);
    } finally {
      setIsRunning(false);
    }
  }, [nodes, edges, isRunning, callApi, setNodes]);

  // Load initial flow
  useEffect(() => {
    const loadInitialFlow = async () => {
      try {
        const res = await callApi('filesystem.read', { path: 'flow.json' });
        if (res.result) {
          const flow = JSON.parse(res.result);
          if (flow.nodes && flow.nodes.length > 0) {
            setNodes(flow.nodes);
            setEdges(flow.edges || []);
          } else {
            setNodes([
              { id: 'start-1', type: 'input', position: { x: 250, y: 50 }, data: { label: 'Start Flow' } }
            ]);
          }
        } else {
          setNodes([
            { id: 'start-1', type: 'input', position: { x: 250, y: 50 }, data: { label: 'Start Flow' } }
          ]);
        }
      } catch (e) {
        setNodes([
          { id: 'start-1', type: 'input', position: { x: 250, y: 50 }, data: { label: 'Start Flow' } }
        ]);
      } finally {
        setIsReady(true);
      }
    };
    loadInitialFlow();
  }, [callApi]);

  const onConnect = useCallback(
    (params: any) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges]
  )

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

  const saveFlow = async () => {
    try {
      // Clean selection state before saving
      const cleanNodes = nodes.map(n => ({ ...n, selected: false }));
      const res = await callApi('filesystem.write', { 
        path: 'flow.json', 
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
        onPaneClick={() => setSelectedNodeId(null)}
        fitView
        style={{ width: '100%', height: '100%' }}
      >
        <Background color="#e2e8f0" gap={20} variant="dots" />
        <Controls />
        <MiniMap />
        
        <Panel position="top-right" style={{ display: 'flex', gap: '10px', padding: '10px', backgroundColor: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(8px)', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', borderRadius: '16px', border: '1px solid #e2e8f0', zIndex: 10 }}>
          <button onClick={addAgent} className="action-btn add">
            <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span>Add Agent</span>
          </button>
          <button onClick={saveFlow} className="action-btn save">
            <svg style={{ width: '18px', height: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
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
