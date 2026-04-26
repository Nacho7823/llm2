# Design: LM Studio Style Right Sidebar

## Goal
Implement a right sidebar in the chat view to provide quick access to model parameters, system prompt, and MCP tool status, mimicking the layout and feel of LM Studio.

## Architecture
The sidebar will be implemented as a local component within the `ChatPage`, ensuring it only appears when the user is actively chatting.

### Components
1. **`RightSidebar`**: The main container for the right panel.
    * Path: `frontend/src/components/RightSidebar.tsx`
    * Props: `config`, `chatSettings`, `onUpdateSettings`.
2. **`SidebarToggle`**: A button to show/hide the sidebar.
    * Location: `ChatPage` header.
3. **`SystemPromptEditor`**: Textarea for viewing and editing the system instructions.
4. **`ParameterSliders`**: Reusable slider components for Temperature, Top-P, etc.
5. **`MCPServerList`**: A status-driven list of available MCP servers and their tools.

## UI/UX
* **Layout**: Flexbox-based 3-column setup when open (Left Nav | Chat | Right Settings).
* **Behavior**: Collapsible using a toggle button.
* **Theme**: Deep dark mode using `#0f172a` (page bg) and `#1e293b` (panel bg).
* **Persistence**: The state (open/closed) should ideally be saved to the session or local storage.

## Data Flow
* The `RightSidebar` will read from and update the active chat's settings (if available) or the global LLM configuration.
* MCP status will be fetched from the existing `configStore` and `mcpServers` state.

## Tasks
1. Create `RightSidebar` and sub-components.
2. Modify `ChatPage.tsx` to include the sidebar layout.
3. Add toggle logic and animations.
4. Polish styles to match LM Studio aesthetics (premium dark theme).
