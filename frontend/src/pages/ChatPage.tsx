import { useState } from 'react';
import { useChat } from '../hooks';
import { ChatBox, RightSidebar } from '../components';

export function ChatPage() {
  const { activeChat, isLoading, isStreaming, sendMessage, stopGeneration } = useChat();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const handleSendMessage = async (content: string) => {
    await sendMessage(content);
  };

  return (
    <div className="flex-1 flex flex-row h-full overflow-hidden">
      <div className="flex-1 flex flex-col h-full bg-[var(--bg)] relative overflow-hidden">
        {/* Toggle Button (when sidebar is closed) */}
        {!isSidebarOpen && (
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="absolute top-4 right-4 z-10 p-2 rounded-lg bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text)] hover:text-[var(--accent)] transition-all shadow-sm"
            title="Open Settings"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
          </button>
        )}

        <ChatBox
          messages={activeChat?.messages || []}
          isLoading={isLoading}
          isStreaming={isStreaming}
          onSendMessage={handleSendMessage}
          onStopGeneration={stopGeneration}
        />
      </div>
      
      <RightSidebar isOpen={isSidebarOpen} />

      {/* Internal Toggle (when sidebar is open) */}
      {isSidebarOpen && (
        <button 
          onClick={() => setIsSidebarOpen(false)}
          className="absolute top-4 right-4 z-20 p-2 text-[var(--text)] hover:text-[var(--accent)] transition-colors"
          title="Close Settings"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}