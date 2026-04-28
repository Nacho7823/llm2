import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from 'react';
import type { Message, ToolCall } from '../../../shared/types';

interface ChatBoxProps {
  messages: Message[];
  isLoading: boolean;
  isStreaming: boolean;
  onSendMessage: (content: string) => void;
  onStopGeneration?: () => void;
  disabled?: boolean;
}

const ToolCallView = ({ tool }: { tool: ToolCall }) => {
  const isError = tool.state === 'error';
  const isPending = tool.state === 'calling';

  return (
    <div className="my-2 border border-[var(--border)] rounded-lg overflow-hidden bg-[var(--bg)] shadow-sm">
      <div className="flex items-center justify-between p-2 bg-[var(--bg-secondary)] border-b border-[var(--border)]">
        <div className="flex items-center gap-2">
          {isPending ? (
            <div className="w-3 h-3 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          ) : (
            <svg className={`w-3.5 h-3.5 ${isError ? 'text-red-500' : 'text-green-500'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          )}
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text)] opacity-70">
            {tool.name}
          </span>
        </div>
        <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${isPending ? 'bg-[var(--accent)]/10 text-[var(--accent)]' : 'bg-gray-500/10 text-gray-500'}`}>
          {tool.state}
        </span>
      </div>
      
      {tool.args && (
        <details className="group">
          <summary className="cursor-pointer p-1.5 text-[9px] text-[var(--text)] opacity-40 hover:opacity-100 flex items-center gap-1 select-none">
            <svg className="w-2.5 h-2.5 transition-transform group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
            Arguments
          </summary>
          <pre className="p-2 text-[10px] bg-[var(--bg-secondary)] font-mono text-[var(--text)] opacity-80 overflow-x-auto">
            {JSON.stringify(tool.args, null, 2)}
          </pre>
        </details>
      )}

      {tool.result && (
        <details className="group border-t border-[var(--border)]">
          <summary className="cursor-pointer p-1.5 text-[9px] text-[var(--text)] opacity-40 hover:opacity-100 flex items-center gap-1 select-none">
            <svg className="w-2.5 h-2.5 transition-transform group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
            Result
          </summary>
          <pre className="p-2 text-[10px] bg-[var(--bg)] font-mono text-[var(--text)] opacity-80 overflow-x-auto max-h-40">
            {typeof tool.result === 'string' ? tool.result : JSON.stringify(tool.result, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
};

const renderMessageContent = (message: Message) => {
  const { content, toolCalls } = message;
  
  // 1. Parse content into parts (text and think blocks)
  const contentParts: { type: 'text' | 'think'; content: string; index: number; timestamp?: number }[] = [];
  
  const thinkRegex = /<think(?: timestamp="(\d+)")?>([\s\S]*?)(?:<\/think>|$)/gi;
  let lastIdx = 0;
  let match;
  let partCounter = 0;

  while ((match = thinkRegex.exec(content)) !== null) {
    if (match.index > lastIdx) {
      const text = content.slice(lastIdx, match.index);
      // Trim text but keep intentional single newlines if they aren't just padding
      if (text.length > 0) {
        contentParts.push({ type: 'text', content: text, index: partCounter++ });
      }
    }
    const ts = match[1] ? parseInt(match[1]) : undefined;
    contentParts.push({ type: 'think', content: match[0], index: partCounter++, timestamp: ts });
    lastIdx = thinkRegex.lastIndex;
  }
  
  if (lastIdx < content.length) {
    const text = content.slice(lastIdx);
    if (text.length > 0) {
      contentParts.push({ type: 'text', content: text, index: partCounter++ });
    }
  }
  
  type RenderableItem = 
    | { type: 'text' | 'think'; content: string; key: string; index: number; timestamp?: number }
    | { type: 'tool'; tool: ToolCall; key: string; timestamp: number };

  const items: RenderableItem[] = [];
  
  if (toolCalls) {
    toolCalls.forEach(tool => {
      items.push({ type: 'tool', tool, key: `tool-${tool.id}`, timestamp: tool.timestamp || 0 });
    });
  }

  contentParts.forEach((part) => {
    items.push({ ...part, key: `part-${part.index}` });
  });

  const sortedItems = [...items].sort((a, b) => {
    const tsA = a.timestamp;
    const tsB = b.timestamp;

    if (tsA !== undefined && tsB !== undefined) {
      if (tsA !== tsB) return tsA - tsB;
    }

    if (('index' in a) && ('index' in b)) {
      return a.index - b.index;
    }

    if ('index' in a) {
      if (a.type === 'think' && tsA === undefined) return -1;
      return 1;
    } else {
      if (b.type === 'think' && tsB === undefined) return 1;
      return -1;
    }
  });

  return (
    <div className="whitespace-pre-wrap break-words">
      {sortedItems.map((item, idx) => {
        if (item.type === 'tool') {
          return <ToolCallView key={item.key} tool={item.tool} />;
        }

        if (item.type === 'think') {
          const part = item.content;
          const lowerPart = part.toLowerCase();
          const isClosed = lowerPart.includes('</think>');
          let thinkText = part.replace(/<think[^>]*>/gi, '').replace(/<\/think>/gi, '').trim();
          
          return (
            <details key={item.key} open={true} className="group bg-[var(--bg)] border border-[var(--border)] rounded-lg text-sm overflow-hidden my-2 shadow-sm">
              <summary className="cursor-pointer p-2.5 flex items-center gap-2 text-[var(--text)] opacity-70 hover:opacity-100 select-none bg-[var(--bg-secondary)] font-medium text-xs uppercase tracking-wider">
                <svg className="w-4 h-4 transition-transform group-open:rotate-90" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
                {isClosed ? 'Thought Process' : 'Thinking...'}
              </summary>
              <div className="p-3 text-[var(--text)] opacity-80 border-t border-[var(--border)] bg-[var(--bg)] font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
                {thinkText || '...'}
                {!isClosed && <span className="inline-block w-1.5 h-3 ml-1 align-middle bg-[var(--accent)] animate-pulse" />}
              </div>
            </details>
          );
        }

        // Clean text: if it's just newlines between blocks, we might want to collapse them
        let text = item.content;
        
        // Trim leading newlines if this is the first text part after a think/tool block
        if (idx > 0 && (sortedItems[idx-1].type === 'think' || sortedItems[idx-1].type === 'tool')) {
            text = text.replace(/^\n+/, '');
        }

        // If after trimming it's empty and we are between blocks, skip it
        if (!text && idx < sortedItems.length - 1) {
            return null;
        }

        return <span key={item.key}>{text}</span>;
      })}
    </div>
  );
};

export function ChatBox({ messages, isLoading, isStreaming, onSendMessage, onStopGeneration, disabled }: ChatBoxProps) {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [shouldAutoScroll, setShouldAutoScroll] = useState(true);

  // Check if user is near bottom
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
    setShouldAutoScroll(isAtBottom);
  };

  useEffect(() => {
    if (shouldAutoScroll) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isStreaming, shouldAutoScroll]);

  // Initial scroll or manual override on new message sent by user
  useEffect(() => {
    if (messages.length > 0 && messages[messages.length - 1].role === 'user') {
      setShouldAutoScroll(true);
    }
  }, [messages.length]);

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
      <div 
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-4"
      >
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
              {renderMessageContent(message)}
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
          {isStreaming ? (
            <button
              type="button"
              onClick={onStopGeneration}
              className="p-3 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-all shadow-sm flex items-center justify-center shrink-0"
              title="Stop generation"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <rect x="6" y="6" width="12" height="12" rx="2" />
              </svg>
            </button>
          ) : (
            <button
              type="submit"
              disabled={disabled || isLoading || !input.trim()}
              className="p-3 bg-[var(--accent)] text-white rounded-xl hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm flex items-center justify-center shrink-0"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          )}
        </div>
      </form>
    </div>
  );
}