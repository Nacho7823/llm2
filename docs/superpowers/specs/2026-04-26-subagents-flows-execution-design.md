# Spec: Subagents Flows - Linear Execution Engine

## Overview
Implement a linear execution engine for the `subagentsflows` extension, allowing users to run a chain of agents where the output of one agent becomes the input for the next, following the n8n model.

## Architecture
- **State Management**: The flow state (which node is running, results of each node) will be managed in the `App.tsx` of the extension.
- **Execution Logic**:
    1. **Identify Entry Point**: Find nodes with no incoming edges.
    2. **Sequential Invocation**: Execute nodes one by one following the edges.
    3. **Data Passing**: The output text from Agent A is prepended or appended to the system/user prompt of Agent B.
- **Visual Feedback**:
    - `AgentNode` will receive a `status` prop (`idle`, `running`, `completed`, `error`).
    - UI will show progress animations during execution.

## Components
- **Toolbar**: Add a "Run Flow" button to the main canvas.
- **AgentNode**: Update to reflect execution status (colors, icons).
- **Execution Log**: A simple panel or toast system to show progress and final results.

## Data Flow
1. User clicks "Run".
2. Extension identifies starting node.
3. Extension calls `fetch('/api/extensions/chat')` (via Bridge).
4. On success, move to next connected node with previous output.
5. Save final state to `flow.json` (optional logging).

## Success Criteria
- A flow with at least 2 connected agents can be executed from start to finish.
- The second agent receives the output of the first as part of its context.
- UI correctly shows which node is currently active.
