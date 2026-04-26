# Subagents Flows - Linear Execution Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a sequential execution engine for the agent flow graph where the output of one agent is passed to the next.

**Architecture:** 
1. Use React state to track execution progress and node results.
2. Traverse the graph starting from nodes with no inputs.
3. Call the LLM Bridge API for each node, passing previous results in the prompt.
4. Update node visuals based on status.

**Tech Stack:** React, @xyflow/react, modlm LLM Bridge API.

---

### Task 1: Update AgentNode for Status Visualization

**Files:**
- Modify: `extensions/subagentsflows/src/nodes/AgentNode.tsx`

- [ ] **Step 1: Update AgentNode to handle status prop**
Modify the style and content based on `data.status` (`idle`, `running`, `completed`, `error`).

```typescript
// Add to AgentNode.tsx
const statusColors = {
  idle: '#94a3b8',
  running: '#3b82f6',
  completed: '#10b981',
  error: '#ef4444'
};
// Use statusColors[data.status] for icons/borders
```

- [ ] **Step 2: Add progress indicator**
Show a spinning icon or pulse animation when `data.status === 'running'`.

- [ ] **Step 3: Commit**
```bash
git add extensions/subagentsflows/src/nodes/AgentNode.tsx
git commit -m "feat(extension): add execution status visualization to AgentNode"
```

### Task 2: Implement Execution Logic in App.tsx

**Files:**
- Modify: `extensions/subagentsflows/src/App.tsx`

- [ ] **Step 1: Add execution state**
Add `isRunning` state and a `runFlow` function.

- [ ] **Step 2: Implement graph traversal**
Find nodes without incoming edges and start the sequence.

```typescript
const runFlow = async () => {
  setIsRunning(true);
  // 1. Find root nodes
  // 2. Loop through connected nodes
  // 3. Call LLM Bridge
  // 4. Update node data with status and result
  setIsRunning(false);
};
```

- [ ] **Step 3: Update Toolbar**
Add a "Run Flow" button that triggers `runFlow`.

- [ ] **Step 4: Commit**
```bash
git add extensions/subagentsflows/src/App.tsx
git commit -m "feat(extension): implement linear execution engine logic"
```

### Task 3: API Integration for Sequential Execution

**Files:**
- Modify: `extensions/subagentsflows/src/App.tsx`

- [ ] **Step 1: Integrate output passing**
Ensure `previousOutput` is passed to the next node's prompt.

- [ ] **Step 2: Test with a 2-node flow**
Create a flow, run it, and verify the second node receives the first node's output.

- [ ] **Step 3: Commit and Build**
```bash
git add extensions/subagentsflows/src/App.tsx
git commit -m "feat(extension): finalize data passing between nodes"
cd extensions/subagentsflows
npm run build
```
