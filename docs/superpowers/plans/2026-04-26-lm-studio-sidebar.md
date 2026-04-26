# LM Studio Sidebar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a collapsible right sidebar in the chat view containing system prompt editing, model parameter sliders, and MCP tool status, following the LM Studio aesthetic.

**Architecture:** A new `RightSidebar` component will be added as a sibling to the chat content area within the `ChatPage`. It will use local state for its toggle and global store state (`useConfigStore`) for the configuration.

**Tech Stack:** React, TailwindCSS, Lucide React (for icons), and Zustand for state management.

---

### Task 1: Create RightSidebar and Modules

**Files:**
- Create: `frontend/src/components/RightSidebar.tsx`
- Create: `frontend/src/components/SidebarModules.tsx`

- [ ] **Step 1: Implement base SidebarModules components**
```tsx
import React from 'react';

export const SidebarSection = ({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) => (
  <div className="mb-6 last:mb-0">
    <div className="flex justify-between items-center mb-3">
      <span className="text-[10px] font-bold text-[var(--text)] uppercase tracking-wider">{title}</span>
      {action}
    </div>
    {children}
  </div>
);

export const Slider = ({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) => (
  <div className="mb-4">
    <div className="flex justify-between text-xs mb-1.5 font-medium">
      <span className="text-[var(--text)]">{label}</span>
      <span className="text-[var(--accent)] font-mono">{value}</span>
    </div>
    <input 
      type="range" 
      min={min} 
      max={max} 
      step={step} 
      value={value} 
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1 bg-[var(--border)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
    />
  </div>
);
```

- [ ] **Step 2: Implement RightSidebar container**
```tsx
import React from 'react';
import { SidebarSection, Slider } from './SidebarModules';
import { useConfigStore } from '../store/configStore';

interface RightSidebarProps {
  isOpen: boolean;
}

export function RightSidebar({ isOpen }: RightSidebarProps) {
  const { config } = useConfigStore();
  const mcpServers = config.mcp?.servers || {};

  if (!isOpen) return null;

  return (
    <aside className="w-80 h-full bg-[var(--bg-secondary)] border-l border-[var(--border)] p-4 overflow-y-auto animate-slide-in-right">
      <SidebarSection title="System Message">
        <textarea 
          className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg p-3 text-xs text-[var(--text-h)] focus:ring-1 focus:ring-[var(--accent)] outline-none min-h-[100px] resize-none"
          placeholder="System instructions..."
          defaultValue="You are a helpful assistant."
        />
      </SidebarSection>

      <SidebarSection title="Model Parameters">
        <Slider 
          label="Temperature" 
          value={0.7} 
          min={0} max={2} step={0.1} 
          onChange={() => {}} 
        />
        <Slider 
          label="Max Tokens" 
          value={2048} 
          min={1} max={8192} step={1} 
          onChange={() => {}} 
        />
      </SidebarSection>

      <SidebarSection title="Active Tools (MCP)">
        <div className="space-y-2">
          {Object.entries(mcpServers).map(([id, server]) => (
            <div key={id} className="flex items-center gap-2 p-2 bg-[var(--bg)] rounded border border-[var(--border)] text-xs">
              <div className={`w-2 h-2 rounded-full ${server.enabled ? 'bg-green-500' : 'bg-gray-400'}`} />
              <span className="truncate">{server.name}</span>
            </div>
          ))}
          {Object.keys(mcpServers).length === 0 && (
            <div className="text-[10px] text-[var(--text)] opacity-50 italic">No MCP servers connected</div>
          )}
        </div>
      </SidebarSection>
    </aside>
  );
}
```

---

### Task 2: Integrate Sidebar into ChatPage

**Files:**
- Modify: `frontend/src/pages/ChatPage.tsx`
- Modify: `frontend/src/components/index.ts`

- [ ] **Step 1: Export RightSidebar**
```typescript
export * from './RightSidebar';
```

- [ ] **Step 2: Update ChatPage with Layout and Toggle**
```tsx
import { useState } from 'react';
import { useChat } from '../hooks';
import { ChatBox, RightSidebar } from '../components';

export function ChatPage() {
  const { activeChat, isLoading, isStreaming, sendMessage } = useChat();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const handleSendMessage = async (content: string) => {
    await sendMessage(content);
  };

  return (
    <div className="flex-1 flex flex-row h-full overflow-hidden">
      <div className="flex-1 flex flex-col h-full bg-[var(--bg)] relative overflow-hidden">
        {/* Toggle Button */}
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className={`absolute top-4 right-4 z-10 p-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text)] hover:text-[var(--accent)] transition-all ${isSidebarOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
        </button>

        <ChatBox
          messages={activeChat?.messages || []}
          isLoading={isLoading}
          isStreaming={isStreaming}
          onSendMessage={handleSendMessage}
        />
      </div>
      
      <RightSidebar isOpen={isSidebarOpen} />

      {/* Internal Toggle for when open */}
      {isSidebarOpen && (
        <button 
          onClick={() => setIsSidebarOpen(false)}
          className="absolute top-4 right-4 z-20 p-2 text-[var(--text)] hover:text-[var(--accent)]"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
```

---

### Task 3: Visual Polish

**Files:**
- Modify: `frontend/src/index.css`

- [ ] **Step 1: Add transition styles**
```css
@keyframes slide-in-right {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}
.animate-slide-in-right {
  animation: slide-in-right 0.2s ease-out;
}
```
