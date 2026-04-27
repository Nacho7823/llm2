import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from 'react';
import type { Message } from '../../../shared/types';

interface ChatBoxProps {
  messages: Message[];
  isLoading: boolean;
  isStreaming: boolean;
  onSendMessage: (content: string) => void;
  disabled?: boolean;
}

const renderMessageContent = (content: string) => {
  if (!content) return <div className="whitespace-pre-wrap break-words">...</div>;

  const parts = content.split(/(<think>[\s\S]*?(?:<\/think>|$))/);

  return (
    <div className="whitespace-pre-wrap break-words">
      {parts.map((part, i) => {
        if (part.startsWith('<think>')) {
          const isClosed = part.endsWith('</think>');
          const thinkText = part.slice(7, isClosed ? -8 : undefined).trim();
          return (
            <details key={i} open={!isClosed} className="group bg-[var(--bg)] border border-[var(--border)] rounded-lg text-sm overflow-hidden my-2 shadow-sm">
              <summary className="cursor-pointer p-2.5 flex items-center gap-2 text-[var(--text)] opacity-70 hover:opacity-100 select-none bg-[var(--bg-secondary)] font-medium text-xs uppercase tracking-wider">
                <svg className="w-4 h-4 transition-transform group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
                {isClosed ? 'Thought Process' : 'Thinking...'}
              </summary>
              <div className="p-3 text-[var(--text)] opacity-80 border-t border-[var(--border)] bg-[var(--bg)] font-mono text-[11px] leading-relaxed">
                {thinkText || '...'}
                {!isClosed && <span className="inline-block w-1.5 h-3 ml-1 align-middle bg-[var(--accent)] animate-pulse" />}
              </div>
            </details>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </div>
  );
};

export function ChatBox({ messages, isLoading, isStreaming, onSendMessage, disabled }: ChatBoxProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isStreaming]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || disabled) return;

    onSendMessage(input.trim());
    setInput('');
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as unknown as FormEvent);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full text-[var(--text)] opacity-50">
            <p>Send a message to start the conversation</p>
          </div>
        )}
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 shadow-sm ${
                message.role === 'user'
                  ? 'bg-[var(--accent)] text-white'
                  : 'bg-[var(--bg-secondary)] border border-[var(--border)] text-[var(--text-h)]'
              }`}
            >
              <div className="text-xs font-medium mb-1 opacity-70">
                {message.role === 'user' ? 'You' : 'Assistant'}
              </div>
              {renderMessageContent(message.content)}
            </div>
          </div>
        ))}
        {(isLoading || isStreaming) && (
          <div className="flex justify-start">
            <div className={`rounded-2xl px-4 py-3 ${isStreaming ? 'bg-[var(--border)]' : 'bg-transparent'}`}>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="p-4 bg-[var(--bg-secondary)] border-t border-[var(--border)]">
        <div className="flex gap-3 items-end max-w-4xl mx-auto">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            disabled={disabled || isLoading}
            className="flex-1 resize-none rounded-xl border border-[var(--border)] p-3 bg-[var(--bg)] text-[var(--text-h)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/10 transition-all"
            rows={1}
          />
          <button
            type="submit"
            disabled={disabled || isLoading || !input.trim()}
            className="p-3 bg-[var(--accent)] text-white rounded-xl hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm flex items-center justify-center shrink-0"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}