# Custom Agents Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a dedicated "Agents" tab in the right sidebar for CRUD operations on custom system prompts.

**Architecture:** Independent `agents.json` backend persistence, REST API in Fastify, Zustand store for frontend state, and React components for UI.

**Tech Stack:** Fastify, React, Zustand, TypeScript.

---

### Task 1: Data Model and Backend Service

**Files:**
- Create: `shared/types/agent.ts`
- Create: `backend/src/services/AgentService.ts`
- Modify: `backend/src/apis/api.ts`

- [ ] **Step 1: Define the `CustomAgent` interface**
- [ ] **Step 2: Create `AgentService` for persistence**
- [ ] **Step 3: Register API routes in `api.ts`**
- [ ] **Step 4: Verify backend API**
  Run: `curl http://localhost:3001/api/agents` (Assuming server is running or test it with a script)

### Task 2: Frontend State Management

**Files:**
- Create: `frontend/src/store/agentStore.ts`

- [ ] **Step 1: Create `useAgentStore` with CRUD methods**
- [ ] **Step 2: Commit backend and store changes**

### Task 3: Right Sidebar UI Integration

**Files:**
- Modify: `frontend/src/components/RightSidebar.tsx`
- Create: `frontend/src/components/AgentsSection.tsx`

- [ ] **Step 1: Implement `AgentsSection.tsx` with list and form views**
- [ ] **Step 2: Update `RightSidebar.tsx` to include "Agents" tab and render `AgentsSection`**
- [ ] **Step 3: Final verification and commit**
