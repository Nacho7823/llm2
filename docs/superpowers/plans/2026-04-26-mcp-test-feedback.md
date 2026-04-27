# MCP Tool Testing Feedback Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Improve the MCP tool testing by providing clear UI feedback and ensuring connection reliability through a proper protocol handshake.

**Architecture:**
- **Backend**: Enhance the test endpoint to perform an `initialize` handshake before listing tools, matching the behavior of the main tool-loading logic.
- **Frontend**: Modify the Tools settings tab to display success/error messages from the `testResults` state directly under each server entry.

**Tech Stack:** Fastify, React, Tailwind CSS (Vanilla CSS variables used in project), MCP SDK.

---

### Task 1: Backend - Reliable MCP Test Handshake

**Files:**
- Modify: `backend/src/apis/mcpApi.ts`

- [ ] **Step 1: Update the test endpoint logic**

Update the `fastify.post('/api/mcp/:id/test', ...)` handler to perform `initialize` for remote servers.

```typescript
// backend/src/apis/mcpApi.ts around line 180
    try {
      if (server.type === 'remote' && server.url) {
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
          'Accept': 'application/json, text/event-stream',
          'Cache-Control': 'no-cache',
          ...server.headers
        };

        // Step 1: Initialize
        await fetch(server.url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 1,
            method: 'initialize',
            params: {
              protocolVersion: '2025-11-25',
              capabilities: {},
              clientInfo: { name: 'modlm', version: '1.0.0' }
            }
          })
        });

        // Step 2: List tools
        const response = await fetch(server.url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            jsonrpc: '2.0',
            id: 2,
            method: 'tools/list',
            params: {}
          })
        });
        // ... rest of the existing response handling logic
```

- [ ] **Step 2: Verify backend compilation**

Run: `npm run build` in `backend`
Expected: Successful build without errors.

- [ ] **Step 3: Commit backend changes**

```bash
git add backend/src/apis/mcpApi.ts
git commit -m "fix(backend): add initialize handshake to mcp test endpoint"
```

---

### Task 2: Frontend - UI Feedback for Test Results

**Files:**
- Modify: `frontend/src/components/Settings.tsx`

- [ ] **Step 1: Render test results in the server list**

Add a display area for `testResults[id]` under the server metadata.

```tsx
// frontend/src/components/Settings.tsx around line 208
                        <div className="text-[10px] text-[var(--text)] font-mono opacity-70">
                          {server.type === 'remote' ? server.url : server.command?.join(' ')}
                        </div>
                        {testResults[id] && (
                          <div className={`mt-1 text-[10px] font-medium flex items-center gap-1 ${
                            testResults[id].success ? 'text-green-500' : 'text-red-500'
                          }`}>
                            {testResults[id].success ? (
                              <>
                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                                </svg>
                                {testResults[id].message}
                              </>
                            ) : (
                              <>
                                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                {testResults[id].message}
                              </>
                            )}
                          </div>
                        )}
```

- [ ] **Step 2: Verify frontend build**

Run: `npm run build` in `frontend`
Expected: Successful build.

- [ ] **Step 3: Commit frontend changes**

```bash
git add frontend/src/components/Settings.tsx
git commit -m "feat(frontend): display mcp test results in settings"
```

---

### Task 3: Final Verification

- [ ] **Step 1: Manual test in browser**
1. Open the application.
2. Go to Settings > Tools.
3. Click "Test" on an existing MCP server.
4. Verify that the result (success or error) appears correctly below the server entry with the appropriate color and icon.
5. Add a dummy remote server with a non-existent URL and verify it shows a connection error.
