# Fork, Join, Condition Nodes Implementation Plan

**Goal:** Add Fork, Join, and Condition node types to the subagentsflows extension.

**Architecture:** Data-driven nodes that operate on text inputs/outputs without LLM calls. Fork duplicates input to two outputs. Join concatenates two inputs. Condition routes to true/false based on boolean evaluation.

**Tech Stack:** React, @xyflow/react, TypeScript

---

### Task 1: ForkNode

**Files:**
- Create: `extensions/subagentsflows/src/nodes/ForkNode.tsx`

- [ ] **Step 1: Create ForkNode.tsx**

```tsx
import { Handle, Position, type NodeProps } from '@xyflow/react';

const statusColors: Record<string, string> = {
  idle: '#94a3b8',
  running: '#3b82f6',
  completed: '#10b981',
  error: '#ef4444'
};

export function ForkNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = statusColors[status] || statusColors.idle;

  return (
    <div
      style={{
        width: '300px',
        minHeight: '60px',
        borderRadius: '16px',
        border: selected ? `2px solid ${statusColor}` : `1px solid ${statusColor}44`,
        backgroundColor: '#ffffff',
        boxShadow: selected ? `0 0 0 4px ${statusColor}22, 0 4px 6px -1px rgba(0, 0, 0, 0.1)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}
    >
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .fork-pulse { animation: spin 1s linear infinite; }
      `}</style>

      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px',
        backgroundColor: selected ? `${statusColor}11` : '#f8fafc',
        borderBottom: '1px solid #f1f5f9'
      }}>
        <div style={{
          height: '36px',
          width: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '10px',
          backgroundColor: '#8b5cf6',
          color: '#ffffff'
        }}>
          {status === 'running' ? (
            <svg style={{ height: '20px', width: '20px', animation: 'spin 1s linear infinite' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          ) : (
            <svg style={{ height: '20px', width: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
          )}
        </div>
        <div>
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>Fork</div>
          <div style={{ fontSize: '10px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>1 → 2</div>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '12px' }}>
        <div style={{ fontSize: '10px', color: '#64748b', textAlign: 'center' }}>
          Duplicates input to both outputs
        </div>
        {data.output && (
          <div style={{
            marginTop: '8px',
            padding: '8px',
            backgroundColor: '#f1f5f9',
            borderRadius: '8px',
            fontSize: '10px',
            color: '#475569',
            maxHeight: '60px',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            Output sent to 2 branches
          </div>
        )}
      </div>

      {/* Input handle (left) */}
      <Handle type="target" position={Position.Left} style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #8b5cf6', left: '-6px' }} />

      {/* Output handles (right - two) */}
      <Handle type="source" position={Position.Right} id="a" style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #8b5cf6', right: '-6px', top: '35%' }} />
      <Handle type="source" position={Position.Right} id="b" style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #8b5cf6', right: '-6px', top: '65%' }} />
    </div>
  );
}
```

---

### Task 2: JoinNode

**Files:**
- Create: `extensions/subagentsflows/src/nodes/JoinNode.tsx`

- [ ] **Step 1: Create JoinNode.tsx**

```tsx
import { Handle, Position, type NodeProps } from '@xyflow/react';

export function JoinNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = status === 'running' ? '#3b82f6' : status === 'completed' ? '#10b981' : status === 'error' ? '#ef4444' : '#94a3b8';

  return (
    <div
      style={{
        width: '300px',
        minHeight: '60px',
        borderRadius: '16px',
        border: selected ? `2px solid ${statusColor}` : `1px solid ${statusColor}44`,
        backgroundColor: '#ffffff',
        boxShadow: selected ? `0 0 0 4px ${statusColor}22, 0 4px 6px -1px rgba(0, 0, 0, 0.1)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px',
        backgroundColor: selected ? `${statusColor}11` : '#f8fafc',
        borderBottom: '1px solid #f1f5f9'
      }}>
        <div style={{
          height: '36px',
          width: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '10px',
          backgroundColor: '#059669',
          color: '#ffffff'
        }}>
          <svg style={{ height: '20px', width: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>Join</div>
          <div style={{ fontSize: '10px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>2 → 1</div>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '12px' }}>
        <div style={{ fontSize: '10px', color: '#64748b', textAlign: 'center' }}>
          Combines two inputs into one
        </div>
        {data.output && (
          <div style={{
            marginTop: '8px',
            padding: '8px',
            backgroundColor: '#f1f5f9',
            borderRadius: '8px',
            fontSize: '10px',
            color: '#475569',
            maxHeight: '60px',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            Merged output
          </div>
        )}
      </div>

      {/* Input handles (left - two) */}
      <Handle type="target" position={Position.Left} id="a" style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #059669', left: '-6px', top: '35%' }} />
      <Handle type="target" position={Position.Left} id="b" style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #059669', left: '-6px', top: '65%' }} />

      {/* Output handle (right) */}
      <Handle type="source" position={Position.Right} style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #059669', right: '-6px' }} />
    </div>
  );
}
```

---

### Task 3: ConditionNode

**Files:**
- Create: `extensions/subagentsflows/src/nodes/ConditionNode.tsx`

- [ ] **Step 1: Create ConditionNode.tsx**

```tsx
import { Handle, Position, type NodeProps } from '@xyflow/react';

export function ConditionNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = status === 'running' ? '#3b82f6' : status === 'completed' ? '#10b981' : status === 'error' ? '#ef4444' : '#94a3b8';

  return (
    <div
      style={{
        width: '300px',
        minHeight: '60px',
        borderRadius: '16px',
        border: selected ? `2px solid ${statusColor}` : `1px solid ${statusColor}44`,
        backgroundColor: '#ffffff',
        boxShadow: selected ? `0 0 0 4px ${statusColor}22, 0 4px 6px -1px rgba(0, 0, 0, 0.1)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}
    >
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '12px',
        backgroundColor: selected ? `${statusColor}11` : '#f8fafc',
        borderBottom: '1px solid #f1f5f9'
      }}>
        <div style={{
          height: '36px',
          width: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '10px',
          backgroundColor: '#f59e0b',
          color: '#ffffff'
        }}>
          <svg style={{ height: '20px', width: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>Condition</div>
          <div style={{ fontSize: '10px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>Boolean Route</div>
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '12px' }}>
        <div style={{ fontSize: '10px', color: '#64748b', textAlign: 'center' }}>
          Routes based on true/false evaluation
        </div>
        {data.output && (
          <div style={{
            marginTop: '8px',
            padding: '8px',
            backgroundColor: '#f1f5f9',
            borderRadius: '8px',
            fontSize: '10px',
            color: '#475569'
          }}>
            Result: {data.output as string}
          </div>
        )}
      </div>

      {/* Input handle (left) */}
      <Handle type="target" position={Position.Left} style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #f59e0b', left: '-6px' }} />

      {/* Output handles (right - true/false) */}
      <Handle type="source" position={Position.Right} id="true" style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #10b981', right: '-6px', top: '35%' }} />
      <Handle type="source" position={Position.Right} id="false" style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #ef4444', right: '-6px', top: '65%' }} />
    </div>
  );
}
```

---

### Task 4: Update App.tsx

**Files:**
- Modify: `extensions/subagentsflows/src/App.tsx:30-32` (nodeTypes registration)
- Modify: `extensions/subagentsflows/src/App.tsx:192-249` (runFlow execution engine)

- [ ] **Step 1: Import new nodes and register in nodeTypes**

Add imports and update nodeTypes:
```typescript
import { AgentNode } from './nodes/AgentNode'
import { ForkNode } from './nodes/ForkNode'
import { JoinNode } from './nodes/JoinNode'
import { ConditionNode } from './nodes/ConditionNode'
import { NodeSidebar } from './components/NodeSidebar'

// ...in nodeTypes useMemo:
const nodeTypes = useMemo(() => ({
  agent: AgentNode,
  fork: ForkNode,
  join: JoinNode,
  condition: ConditionNode
}), [])
```

- [ ] **Step 2: Update execution engine to handle new node types**

In `executeNode` function, after the agent block add:

```typescript
} else if (node.type === 'fork') {
  // Fork: pass same input to both outputs
  setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'completed' } } : n));
  nodeOutputs.set(nodeId, inputs || "");
  executedIds.add(nodeId);

  // Trigger both output edges
  const nextEdges = edges.filter(e => e.source === nodeId);
  for (const edge of nextEdges) {
    await new Promise(r => setTimeout(r, 300));
    await executeNode(edge.target);
  }

} else if (node.type === 'join') {
  // Join: concatenate multiple inputs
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
  // Condition: evaluate boolean and route
  const isTrue = /^(yes|true|1|si)$/i.test(inputs.trim());
  const output = isTrue ? "TRUE" : "FALSE";

  setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'completed', output } } : n));
  nodeOutputs.set(nodeId, output);
  executedIds.add(nodeId);

  // Route to appropriate edge
  const nextEdges = edges.filter(e => e.source === nodeId);
  const targetEdge = nextEdges.find(e => e.sourceHandle === (isTrue ? 'true' : 'false')) || nextEdges[0];
  if (targetEdge) {
    await new Promise(r => setTimeout(r, 300));
    await executeNode(targetEdge.target);
  }
}
```

- [ ] **Step 3: Add helper buttons for new node types**

Add to the Panel section (after addAgent button):
```typescript
<button onClick={() => addNode('fork')} className="action-btn-small" title="Add Fork">
  <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="#8b5cf6">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
  </svg>
</button>
<button onClick={() => addNode('join')} className="action-btn-small" title="Add Join">
  <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="#059669">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
  </svg>
</button>
<button onClick={() => addNode('condition')} className="action-btn-small" title="Add Condition">
  <svg style={{ width: '16px', height: '16px' }} fill="none" viewBox="0 0 24 24" stroke="#f59e0b">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
  </svg>
</button>
```

Add the `addNode` function:
```typescript
const addNode = (type: string) => {
  const id = `${type}-${Date.now()}`
  const newNode: Node = {
    id,
    type,
    position: { x: Math.random() * 400, y: Math.random() * 300 + 100 },
    data: { label: type.charAt(0).toUpperCase() + type.slice(1) }
  }
  setNodes((nds) => [...nds, newNode])
}
```

- [ ] **Step 4: Build and verify**

Run: `npm run build` in `extensions/subagentsflows/`
Expected: Success with no errors

---

### Verification

1. Create a flow: Start → Agent → Fork → [Agent A, Agent B] → Join → Output
2. Run flow and verify Fork sends same data to both branches
3. Create a flow with Condition: Start → Agent → Condition → [True: Output A, False: Output B]
4. Test with "yes" input → should go to true branch; with "no" → should go to false branch