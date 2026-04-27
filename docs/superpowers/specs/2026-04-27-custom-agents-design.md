# Custom Agents CRUD Design

**Date:** 2026-04-27
**Topic:** Support for creating and managing custom agents in the Right Sidebar.

## Summary
Add a dedicated "Agents" tab in the right sidebar of the chat page. This tab will allow users to Create, Read, Update, and Delete (CRUD) custom agents, each with a name and a system prompt. Selecting an agent will apply its system prompt to the active chat configuration.

## Architecture
- **Storage**: Independent `agents.json` file in the project root.
- **Backend**: `AgentService` for data management and REST endpoints in `api.ts`.
- **Frontend State**: Zustand `useAgentStore` for synchronization and local UI state.
- **UI Components**:
    - Tabbed navigation in `RightSidebar.tsx`.
    - `AgentsSection.tsx` for list and form management.

## Data Model
```typescript
export interface CustomAgent {
  id: string;
  name: string;
  systemPrompt: string;
  createdAt: number;
  updatedAt: number;
}
```

## API Endpoints
- `GET /api/agents`: Retrieve list of agents.
- `POST /api/agents`: Create agent (body: `{ name, systemPrompt }`).
- `PATCH /api/agents/:id`: Update agent (body: `Partial<CustomAgent>`).
- `DELETE /api/agents/:id`: Delete agent.

## User Experience
1. User clicks "Agents" tab in Right Sidebar.
2. User sees a list of existing agents.
3. User can click "New Agent" to open a form.
4. User can click "Edit" on an existing agent.
5. User can click an agent to activate it (sets `config.llm.systemPrompt`).
6. User can click "Delete" to remove an agent.

## Success Criteria
- Agents persist across application restarts.
- The "Agents" tab is accessible and functional in the chat page.
- Selecting an agent correctly updates the behavior of the current chat session.
