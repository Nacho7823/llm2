# Conditional Agent Node Implementation Plan

**Goal:** Add a new "Conditional Agent" node that uses LLM to route data through multiple named outputs.

**Architecture:** A custom ReactFlow node with dynamic output handles based on user-defined labels. The execution engine uses an LLM to select exactly one label from the list based on the input text.

**Tech Stack:** React, @xyflow/react, TypeScript, modlm Extension API

---

### Task 1: Create ConditionalAgentNode UI

**Files:**
- Create: `extensions/subagentsflows/src/nodes/ConditionalAgentNode.tsx`

- [ ] **Step 1: Implement the UI component**
  - Use the 300px fixed width style.
  - Add multiple `source` handles on the right.
  - Display the current list of possible outputs in the node body.

```tsx
import { Handle, Position, type NodeProps } from '@xyflow/react';

const statusColors: Record<string, string> = {
  idle: '#94a3b8',
  running: '#3b82f6',
  completed: '#10b981',
  error: '#ef4444'
};

export function ConditionalAgentNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = statusColors[status] || statusColors.idle;
  const options = (data.options as string[]) || ['True', 'False'];

  return (
    <div style={{
      width: '300px',
      borderRadius: '16px',
      border: selected ? `2px solid ${statusColor}` : `1px solid ${statusColor}44`,
      backgroundColor: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', backgroundColor: '#f8fafc', borderBottom: '1px solid #f1f5f9' }}>
        <div style={{ height: '36px', width: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '10px', backgroundColor: '#ec4899', color: '#ffffff' }}>
          <svg style={{ height: '20px', width: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>{data.label || 'Condition Agent'}</div>
          <div style={{ fontSize: '10px', fontWeight: '600', color: '#64748b' }}>LLM ROUTER</div>
        </div>
      </div>
      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ fontSize: '10px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase' }}>Options</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {options.map((opt, i) => (
            <div key={i} style={{ padding: '4px 8px', backgroundColor: '#f1f5f9', borderRadius: '6px', fontSize: '10px', color: '#475569', border: '1px solid #e2e8f0' }}>
              {opt}
            </div>
          ))}
        </div>
        {data.output && (
          <div style={{ marginTop: '4px', padding: '8px', backgroundColor: '#fdf2f8', borderRadius: '8px', border: '1px solid #fbcfe8', fontSize: '11px', color: '#be185d' }}>
            <strong>Decision:</strong> {data.output}
          </div>
        )}
      </div>
      <Handle type="target" position={Position.Left} style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #ec4899', left: '-6px' }} />
      {options.map((opt, i) => (
        <Handle 
          key={i}
          type="source" 
          position={Position.Right} 
          id={opt} 
          style={{ 
            width: '12px', 
            height: '12px', 
            background: '#ffffff', 
            border: '3px solid #ec4899', 
            right: '-6px', 
            top: `${((i + 1) / (options.length + 1)) * 100}%` 
          }} 
        />
      ))}
    </div>
  );
}
```

### Task 2: Register Node and Update Sidebar

**Files:**
- Modify: `extensions/subagentsflows/src/App.tsx` (Register component)
- Modify: `extensions/subagentsflows/src/components/NodeSidebar.tsx` (Add configuration UI)

- [ ] **Step 1: Register in App.tsx**
  - Add to `nodeTypes`.
  - Add `addNode('conditionalAgent')` button.

- [ ] **Step 2: Update NodeSidebar.tsx**
  - Add an input for "Options" (comma-separated).
  - Add "Instructions" for the routing criteria.

### Task 3: Execution Logic

**Files:**
- Modify: `extensions/subagentsflows/src/App.tsx` (Update `runFlow`)

- [ ] **Step 1: Implement LLM Routing**
  - Inject the list of options into the system prompt.
  - Instruct the LLM to output ONLY the chosen label.
  - Match the output to the `sourceHandle` to continue execution.

```typescript
} else if (node.type === 'conditionalAgent') {
  setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'running' } } : n));
  const options = node.data.options || ['True', 'False'];
  const instructions = node.data.instructions || 'Select the best category for the input.';
  
  const messages = [
    { role: 'system', content: `CRITICAL: You are a routing agent. Based on the input, you MUST select exactly one category from this list: [${options.join(', ')}]. \nLogic: ${instructions}\nOutput ONLY the category name, nothing else.` },
    { role: 'user', content: inputs }
  ];

  try {
    const res = await callApi('llm.chat', { messages });
    const choice = res.result?.text?.trim() || "";
    // Clean choice (remove quotes, dots)
    const validChoice = options.find(opt => choice.toLowerCase().includes(opt.toLowerCase())) || options[0];
    
    setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'completed', output: validChoice } } : n));
    nodeOutputs.set(nodeId, inputs); // Pass input forward too
    executedIds.add(nodeId);

    const nextEdges = edges.filter(e => e.source === nodeId && e.sourceHandle === validChoice);
    for (const edge of nextEdges) {
      await executeNode(edge.target);
    }
  } catch (e) {
    setNodes(nds => nds.map(n => n.id === nodeId ? { ...n, data: { ...n.data, status: 'error' } } : n));
  }
}
```

---

### Verification
1. Create a `ConditionalAgent`.
2. Set options: `Positive, Negative, Neutral`.
3. Connect 3 agents to those outputs.
4. Input: "I love this product!"
5. Expected: Routes to `Positive`.
