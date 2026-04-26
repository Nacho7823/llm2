import type { Chat } from '../../../shared/types';

interface SideBarHistoryProps {
  chats: Chat[];
  activeChatId: string | null;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  onOpenSettings?: () => void;
  onOpenExtensions?: () => void;
}

export function SideBarHistory({
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onOpenSettings,
  onOpenExtensions
}: SideBarHistoryProps) {
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString();
  };

  const groupedChats = chats.reduce((acc, chat) => {
    const date = formatDate(chat.updatedAt);
    if (!acc[date]) acc[date] = [];
    acc[date].push(chat);
    return acc;
  }, {} as Record<string, Chat[]>);

  return (
    <div className="flex flex-col h-full w-72 bg-[var(--bg-secondary)] border-r border-[var(--border)]">
      <div className="p-4 border-b border-[var(--border)]">
        <button
          onClick={onNewChat}
          className="w-full px-4 py-2.5 bg-[var(--accent)] text-white rounded-xl hover:bg-[var(--accent-hover)] transition-all font-medium flex items-center justify-center gap-2 shadow-sm"
        >
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          New Chat
        </button>
      </div>

      <div class="flex-1 overflow-y-auto">
        {Object.entries(groupedChats).map(([date, dateChats]) => (
          <div key={date}>
            <div class="px-4 py-2 text-xs font-semibold text-[var(--text)] uppercase tracking-wider">
              {date}
            </div>
            {dateChats.map((chat) => (
              <div
                key={chat.id}
                class={`group flex items-center px-4 py-3 cursor-pointer hover:bg-[var(--border)] transition-colors ${
                  chat.id === activeChatId ? 'bg-[var(--border)]' : ''
                }`}
                onClick={() => onSelectChat(chat.id)}
              >
                <div class="flex-1 min-w-0">
                  <div class="truncate font-medium text-[var(--text-h)]">{chat.title || 'Untitled'}</div>
                  <div class="text-xs text-[var(--text)] truncate mt-0.5">
                    {chat.messages[chat.messages.length - 1]?.content.slice(0, 50) || 'No messages'}
                    {(chat.messages[chat.messages.length - 1]?.content.length || 0) > 50 ? '...' : ''}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteChat(chat.id);
                  }}
                  class="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-500/20 rounded-lg text-red-500 transition-opacity"
                >
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        ))}
        {chats.length === 0 && (
          <div class="p-6 text-center text-[var(--text)] opacity-60">
            <svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p class="text-sm">No conversations yet</p>
            <p class="text-xs mt-1">Start a new chat to begin</p>
          </div>
        )}
      </div>

      <div class="p-3 border-t border-[var(--border)] space-y-1">
        <button
          onClick={onOpenExtensions}
          class="w-full px-4 py-2.5 text-left rounded-lg hover:bg-[var(--border)] transition-colors flex items-center gap-3 text-[var(--text-h)]"
        >
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z" />
          </svg>
          Extensions
        </button>
        <button
          onClick={onOpenSettings}
          class="w-full px-4 py-2.5 text-left rounded-lg hover:bg-[var(--border)] transition-colors flex items-center gap-3 text-[var(--text-h)]"
        >
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Settings
        </button>
      </div>
    </div>
  );
}