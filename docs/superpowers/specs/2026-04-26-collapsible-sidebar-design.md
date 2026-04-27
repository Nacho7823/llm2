# Design Spec: Collapsible Left Sidebar (Mini-Sidebar)

Implement a collapsible mechanism for the left sidebar (`SideBarHistory`) to allow users to regain horizontal space while maintaining quick access to key navigation items.

## Goals
- Add a "Mini-Sidebar" mode (collapsed state).
- Provide a smooth, high-end transition between expanded and collapsed states.
- Ensure the main content area adjusts correctly.

## User Review Required
> [!IMPORTANT]
> The sidebar will collapse to a width of **68px**, showing only icons and a simplified view of the "New Chat" button. Full chat titles will be hidden in this state.

## Proposed Changes

### 1. UI State Management [NEW]
#### `frontend/src/store/uiStore.ts`
Create a new Zustand store to manage UI-related states that should persist across navigation.
- State: `isSidebarCollapsed: boolean`
- Actions: `toggleSidebar()`, `setSidebarCollapsed(value: boolean)`

### 2. Sidebar Component [MODIFY]
#### `frontend/src/components/SideBarHistory.tsx`
- **Toggle Button:** Add a chevron/menu button at the top-right of the sidebar header.
- **Dynamic Styling:** Use Tailwind classes to transition width (`w-72` to `w-[68px]`).
- **Conditional Rendering:** 
  - Hide text labels for "New Chat", "Extensions", and "Settings" when collapsed.
  - Hide the chat history list or show only small avatars/indicators if applicable (for now, hide text and show icons).
- **Smooth Transitions:** Apply `transition-all duration-300 ease-in-out` to the sidebar container.

### 3. Layout Integration [MODIFY]
#### `frontend/src/App.tsx`
- Ensure the `Layout` component uses the `uiStore` to determine if the sidebar is collapsed, ensuring the `main` container occupies the remaining space correctly (which it should naturally do with `flex-1`).

## Verification Plan

### Automated Tests
- N/A (UI visual check preferred).

### Manual Verification
1. Click the toggle button to collapse the sidebar.
2. Verify the transition is smooth.
3. Verify that the "New Chat" button remains accessible as an icon.
4. Verify that "Settings" and "Extensions" remain accessible as icons.
5. Expand the sidebar and verify everything returns to normal.
6. Refresh the page (if using persistence) to ensure state is maintained.
