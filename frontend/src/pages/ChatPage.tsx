import { useChat } from '../hooks';
import { ChatBox } from '../components/ChatBox';

export function ChatPage() {
  const { activeChat, isLoading, isStreaming, sendMessage, createNewChat } = useChat();

  const handleNewChat = async () => {
    await createNewChat();
  };

  const handleSendMessage = async (content: string) => {
    await sendMessage(content);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[var(--bg)] overflow-hidden">
      <ChatBox
        messages={activeChat?.messages || []}
        isLoading={isLoading}
        isStreaming={isStreaming}
        onSendMessage={handleSendMessage}
      />
    </div>
  );
}