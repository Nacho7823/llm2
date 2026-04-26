# Spec: Subagents Flows UI Redesign & CRUD

## Overview
Redesign the `subagentsflows` extension UI to improve usability (fixed-width nodes, scrolling results) and implement a full CRUD system for managing multiple workflow files.

## UI Redesign
### AgentNode
- **Width**: Fixed at `300px`.
- **Result Area**: 
    - `max-height`: `150px`.
    - `overflow-y`: `auto` (custom styled scrollbar).
    - Font size reduced to `12px` for better readability.
- **Visuals**:
    - Border radius: `16px`.
    - Enhanced shadows and status-based border colors.
    - Added "View Details" button to open the result in the sidebar.

### Sidebar
- **Theme**: High-contrast minimal design.
- **Components**:
    - Reorganized inputs into cards/sections.
    - Action buttons for "Save Changes" and "Delete Node" with semantic colors.
    - Improved Playground chat view with distinct user/agent message bubbles.

## Flow CRUD System
### State & Storage
- **Directory**: All flows stored as `.json` files in the extension root.
- **Current Flow**: Track `currentFlowName` in state.

### Actions
- **List**: Scan extension directory for `.json` files using `filesystem.list`.
- **Create**: "New Flow" button creates an empty flow file and sets it as active.
- **Save/Rename**: "Save As" functionality to duplicate or rename flows.
- **Delete**: Remove flow files with a confirmation dialog.

### UI Integration
- **Header Selector**: A dropdown menu in the top panel to switch between flows.
- **Toolbar**: Add "Delete Flow" and "New Flow" buttons.

## Data Passing
- Ensure switching flows correctly reloads the graph and resets execution states.
- Auto-save current flow name to a local `last_flow.txt` to restore on reload.
