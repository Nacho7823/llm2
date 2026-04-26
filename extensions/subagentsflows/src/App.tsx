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

const initialNodes: Node[] = [
  { 
    id: 'start-1', 
    type: 'input', 
    position: { x: 250, y: 50 }, 
    data: { label: 'Start Flow' } 
  }
]

const EXTENSION_ID = 'subagentsflows';

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState([])
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  const nodeTypes = useMemo(() => ({
    agent: AgentNode
  }), [])

  const onConnect = useCallback(
    (params: any) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges]
  )

  const callApi = async (method: string, args: any) => {
    const response = await fetch(`/api/extensions/${EXTENSION_ID}/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ method, args })
    });
    return response.json();
  };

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
    const res = await callApi('filesystem.write', { 
      path: 'flow.json', 
      content: JSON.stringify({ nodes, edges }, null, 2) 
    });
    if (res.success) {
      alert('Workflow configuration saved.');
    }
  }

  const onNodeClick = (_: any, node: Node) => {
    setSelectedNodeId(node.id)
  }

  const updateNodeData = (id: string, newData: any) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === id) {
          return { ...node, data: newData }
        }
        return node
      })
    )
  }

  const handleTestAgent = async (id: string, config: any) => {
    const node = nodes.find(n => n.id === id);
    if (!node) return;

    try {
      const messages = [
        { role: 'system', content: `You are an agent with the role: ${node.data.role}. Instructions: ${node.data.instructions}` },
        { role: 'user', content: config.prompt }
      ];

      const res = await callApi('llm.chat', { messages });
      if (res.result) {
        alert(`Agent Response:\n\n${res.result.text}`);
      }
    } catch (err) {
      console.error('Test execution failed:', err);
      alert('Failed to test agent. Check console for details.');
    }
  };

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) || null,
    [nodes, selectedNodeId]
  )

  return (
    <div style={{ width: '100%', height: '100%', background: '#f1f5f9' }}>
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
      >
        <Background color="#cbd5e1" gap={20} variant="dots" />
        <Controls />
        <MiniMap />
        
        <Panel position="top-right" className="flex gap-2 p-1.5 bg-white shadow-xl shadow-slate-200/50 rounded-xl border border-slate-200">
          <button onClick={addAgent} style={btnStyle} className="hover:bg-slate-50 hover:border-slate-300">
            <svg className="w-4 h-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span className="text-slate-700">Add Agent</span>
          </button>
          <div className="w-[1px] bg-slate-100 my-1 mx-0.5" />
          <button onClick={saveFlow} style={btnStyle} className="bg-slate-900 !text-white border-slate-900 hover:bg-black">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
            </svg>
            Save Flow
          </button>
        </Panel>
      </ReactFlow>

      <NodeSidebar 
        node={selectedNode} 
        onUpdate={updateNodeData} 
        onClose={() => setSelectedNodeId(null)} 
        onTestAgent={handleTestAgent}
      />
    </div>
  )
}

const btnStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '8px 14px',
  background: '#fff',
  border: '1px solid #e2e8f0',
  borderRadius: '8px',
  cursor: 'pointer',
  fontSize: '11px',
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.025em',
  transition: 'all 0.15s ease'
}
