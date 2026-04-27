# Collapsible Left Sidebar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a collapsible left sidebar with a smooth transition and a mini-sidebar mode.

**Architecture:** Use a Zustand store for UI state management. Use Tailwind CSS transitions for smooth width changes.

**Tech Stack:** React, TypeScript, Tailwind CSS, Zustand.

---

### Task 1: UI State Store
**Files:**
- Create: `frontend/src/store/uiStore.ts`
- Modify: `frontend/src/store/index.ts`

- [ ] **Step 1: Create the uiStore**
```typescript
import { create } from 'zustand';

interface UIState {
  isSidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
}

export const useUIStore = create<UIState>((set) => ({
  isSidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
  setSidebarCollapsed: (isSidebarCollapsed) => set({ isSidebarCollapsed }),
}));
```

- [ ] **Step 2: Export the uiStore**
```typescript
export * from './uiStore';
```
(Add to `frontend/src/store/index.ts`)

- [ ] **Step 3: Commit**
```bash
git add frontend/src/store/uiStore.ts frontend/src/store/index.ts
git commit -m "feat: add uiStore for sidebar state"
```

---

### Task 2: SideBarHistory Layout Refactor
**Files:**
- Modify: `frontend/src/components/SideBarHistory.tsx`

- [ ] **Step 1: Integrate uiStore and add toggle button**
```tsx
import { useUIStore } from '../store/uiStore';

// Inside SideBarHistory component:
const { isSidebarCollapsed, toggleSidebar } = useUIStore();

// Wrap the return in a transition-ready container:
<div className={`flex flex-col h-full bg-[var(--bg-secondary)] border-r border-[var(--border)] transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'w-[68px]' : 'w-72'}`}>
  <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
    {!isSidebarCollapsed && (
      <button
        onClick={onNewChat}
        className="flex-1 px-4 py-2.5 bg-[var(--accent)] text-white rounded-xl hover:bg-[var(--accent-hover)] transition-all font-medium flex items-center justify-center gap-2 shadow-sm"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
        </svg>
        New Chat
      </button>
    )}
    {isSidebarCollapsed && (
      <button
        onClick={onNewChat}
        className="p-2.5 bg-[var(--accent)] text-white rounded-xl hover:bg-[var(--accent-hover)] transition-all shadow-sm mx-auto"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
        </svg>
      </button>
    )}
    <button
      onClick={toggleSidebar}
      className={`p-2 rounded-lg hover:bg-[var(--border)] text-[var(--text)] transition-colors ${isSidebarCollapsed ? 'mx-auto mt-2' : 'ml-2'}`}
    >
      <svg className={`w-5 h-5 transition-transform duration-300 ${isSidebarCollapsed ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
      </svg>
    </button>
  </div>
  {/* ... rest of the component ... */}
</div>
```

- [ ] **Step 2: Update list items and footer**
Conditionally hide text using `opacity-0` and `pointer-events-none` for smooth fading, or simply omit if collapsed.
```tsx
// Example for chat item:
<div className="flex-1 min-w-0 transition-opacity duration-300" style={{ opacity: isSidebarCollapsed ? 0 : 1 }}>
  {!isSidebarCollapsed && (
    <>
      <div className="truncate font-medium text-[var(--text-h)]">{chat.title || 'Untitled'}</div>
      <div className="text-xs text-[var(--text)] truncate mt-0.5">...</div>
    </>
  )}
</div>

// Example for footer buttons:
<button onClick={onOpenSettings} className="w-full px-4 py-2.5 text-left rounded-lg hover:bg-[var(--border)] transition-colors flex items-center gap-3 text-[var(--text-h)]">
  <svg className="w-5 h-5 shrink-0" ... />
  {!isSidebarCollapsed && <span>Settings</span>}
</button>
```

- [ ] **Step 3: Commit**
```bash
git add frontend/src/components/SideBarHistory.tsx
git commit -m "feat: implement collapsible sidebar UI"
```

---

### Task 3: Final Polish and Verification
**Files:**
- Modify: `frontend/src/App.tsx` (if needed, but usually flex-1 handles it)

- [ ] **Step 1: Verify layout responsiveness**
Check that the `main` content expands and shrinks smoothly without jumping.

- [ ] **Step 2: Add tooltips (Optional but Premium)**
If collapsed, show tooltips for the icons. (For now, just verify basic functionality).

- [ ] **Step 3: Final Verification**
- Open the app.
- Click toggle button.
- Observe animation.
- Check "New Chat", "Settings", "Extensions" functionality in both states.

- [ ] **Step 4: Commit**
```bash
git commit -m "chore: final polish for collapsible sidebar"
```
