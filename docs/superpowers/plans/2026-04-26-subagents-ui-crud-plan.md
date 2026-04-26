# Subagents Flows UI Redesign & CRUD Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign AgentNode for fixed-width/scrolling, improve Sidebar UI, and implement a full CRUD system for workflow files.

**Architecture:**
1. **UI**: Update `AgentNode.tsx` and `NodeSidebar.tsx` with new styles and scrolling containers.
2. **CRUD**: Add flow management logic in `App.tsx` using `filesystem.list`, `read`, and `write`.
3. **Storage**: Manage multiple `.json` files in the extension root.

**Tech Stack:** React, @xyflow/react, modlm extension Bridge API.

---

### Task 1: Redesign AgentNode UI

**Files:**
- Modify: `extensions/subagentsflows/src/nodes/AgentNode.tsx`

- [ ] **Step 1: Apply fixed width and scrollable result area**
Update the main container to `300px` width and the result area to have a `max-height` with scroll.

```typescript
// AgentNode.tsx snippet
<div style={{
  width: '300px',
  // ... rest of styles
}}>
  {/* ... */}
  {data.output && (
    <div style={{ 
      maxHeight: '150px', 
      overflowY: 'auto',
      padding: '10px',
      fontSize: '12px',
      // custom scrollbar styles...
    }}>
      {data.output}
    </div>
  )}
</div>
```

- [ ] **Step 2: Improve visual aesthetics**
Update border-radius to `16px` and refine shadows/colors.

- [ ] **Step 3: Build to verify**
Run: `cd extensions/subagentsflows && npm run build`

### Task 2: Implement Flow CRUD System

**Files:**
- Modify: `extensions/subagentsflows/src/App.tsx`

- [ ] **Step 1: Add flow management state**
Add `flowsList`, `currentFlowName`, and `showFlowMenu`.

- [ ] **Step 2: Implement flow discovery**
Use `callApi('filesystem.list', { path: '.' })` to find all `.json` files.

- [ ] **Step 3: Implement Create, Load, and Delete**
Write functions `createNewFlow(name)`, `loadFlow(name)`, and `deleteFlow(name)`.

- [ ] **Step 4: Add UI for Flow Management**
Add a dropdown/menu in the Header to switch flows and buttons for "New" and "Delete".

### Task 3: Refine Sidebar UI

**Files:**
- Modify: `extensions/subagentsflows/src/components/NodeSidebar.tsx`

- [ ] **Step 1: Redesign inputs and layout**
Apply high-contrast minimal theme, better spacing, and card-like sections.

- [ ] **Step 2: Improve Playground view**
Style the chat area with bubbles and better contrast.

- [ ] **Step 3: Final build and verification**
Run: `npm run build` in extension folder.
