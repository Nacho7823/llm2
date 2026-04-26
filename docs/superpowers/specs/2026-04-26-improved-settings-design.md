# Design: Improved Settings Page with Bottom Navigation

## Goal
Redesign the settings page to use a category-based layout with a bottom navigation bar for switching between LLM, MCP, and UI configurations.

## Architecture
The settings page will transition from a single long form to a tabbed view managed by internal state.

### Components
1. **`Settings` (Container)**:
    * Path: `frontend/src/components/Settings.tsx`
    * State: `activeTab` ('llm' | 'mcp' | 'ui' | 'advanced').
2. **Category Views**:
    * `LLMSettings`: Form for provider, model, API key.
    * `MCPSettings`: Server list and add-server form.
    * `UISettings`: Theme selection and language.
3. **`BottomNav`**:
    * A horizontal bar at the bottom of the content area for tab switching.

## UI/UX
* **Layout**: Fixed bottom bar with icons and text.
* **Themes**: Premium dark mode styling using the same palette as the Right Sidebar (#0f172a, #1e293b).
* **Navigation**: Clicking a bottom tab instantly switches the view without a full page reload.

## Tasks
1. Refactor `Settings.tsx` into categorized sub-components.
2. Implement the `BottomNav` component with active states.
3. Update `SettingsPage.tsx` layout to accommodate the fixed bottom bar.
4. Polish transitions between settings categories.
