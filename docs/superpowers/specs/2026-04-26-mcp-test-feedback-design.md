# Spec: MCP Tool Testing Feedback and Reliability

This document outlines the design for improving the "Test" button functionality in the Tools settings page.

## Problem Statement
1. **Frontend**: The "Test" button for MCP servers triggers a connection test, but the results (success or error) are not displayed to the user, leading to a confusing experience.
2. **Backend**: The test endpoint for remote MCP servers (`/api/mcp/:id/test`) skips the standard `initialize` handshake, which causes failures for servers that strictly follow the MCP protocol.

## Proposed Changes

### Frontend: UI Feedback
Modify `src/components/Settings.tsx` to display the test results stored in the `testResults` state.

- **Location**: Below the server's metadata (URL or command).
- **Appearance**:
    - **Success**: Green text (`text-green-500` or similar) with a checkmark icon. Example: `✓ Connected! Found 5 tools`.
    - **Failure**: Red text (`text-red-500` or similar) with an error icon. Example: `✗ Connection failed: [Error Message]`.
- **Interactivity**: The message appears as soon as the test completes and stays visible until the component is unmounted or a new test starts for that server.

### Backend: Reliability Improvement
Update `src/apis/mcpApi.ts` to ensure consistent behavior between the test endpoint and the actual tool listing logic.

- **Handshake**: Implement the `initialize` method call before calling `tools/list` in the `/api/mcp/:id/test` endpoint for remote servers.
- **Error Handling**: Capture and return more descriptive error messages to the frontend.

## Success Criteria
- Clicking "Test" shows a loading state (already implemented as `...`).
- After completion, a clear success or error message appears below the server entry.
- Remote MCP servers that require initialization now pass the test successfully.
- No regressions in other MCP functionalities (adding, deleting, or toggling servers).
