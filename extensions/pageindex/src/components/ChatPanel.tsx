import { useState, useRef, useEffect } from 'react';
import type { IndexedDoc } from '../App';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: any[];
}

interface ChatPanelProps {
  doc: IndexedDoc | null;
  onQuery: (question: string) => Promise<any>;
  isLoading: boolean;
}

export function ChatPanel({ doc, onQuery, isLoading }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isStreaming || !doc) return;

    const question = input.trim();
    setInput('');
    setIsStreaming(true);

    const userMsg: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: question
    };
    setMessages(prev => [...prev, userMsg]);

    try {
      const result = await onQuery(question);
      
      const assistantMsg: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: typeof result === 'string' ? result : (result?.content?.[0]?.text || result?.text || JSON.stringify(result, null, 2)),
        sources: result?.sources || result?.references
      };
      setMessages(prev => [...prev, assistantMsg]);
    } catch (e: any) {
      const errorMsg: Message = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'Error: ' + (e.message || 'Failed to get response')
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="chat-panel">
      <div className="chat-header">
        <div className="doc-indicator">
          <div className="pulse-dot"></div>
          <span>{doc ? `Analyzing: ${doc.name}` : 'Ready for queries'}</span>
        </div>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-welcome">
            <div className="welcome-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                <path d="M8 9h8" />
                <path d="M8 13h6" />
              </svg>
            </div>
            <h3>Smart Document Assistant</h3>
            <p>Ask anything about <strong>{doc?.name || 'your document'}</strong>. I'll search the indexed structure to find the most relevant answers.</p>
            <div className="suggested-queries">
              <button onClick={() => setInput("What is the main topic of this document?")} className="query-pill">Main topic?</button>
              <button onClick={() => setInput("Give me a detailed summary.")} className="query-pill">Summary</button>
              <button onClick={() => setInput("Are there any specific dates mentioned?")} className="query-pill">Key dates</button>
            </div>
          </div>
        ) : (
          messages.map(msg => (
            <div key={msg.id} className={`message-row ${msg.role}`}>
              <div className="msg-avatar">
                {msg.role === 'user' ? 'U' : 'AI'}
              </div>
              <div className="msg-bubble-container">
                <div className="msg-bubble">
                  {msg.content}
                </div>
                {msg.sources && msg.sources.length > 0 && (
                  <div className="msg-sources">
                    <span className="source-label">References:</span>
                    {msg.sources.map((s, i) => (
                      <span key={i} className="source-link">Page {s.page || s.section || '?'}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {isStreaming && (
          <div className="message-row assistant">
            <div className="msg-avatar ai-avatar">AI</div>
            <div className="msg-bubble-container">
              <div className="msg-bubble typing">
                <span className="dot"></span>
                <span className="dot"></span>
                <span className="dot"></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-area">
        <form className="input-form" onSubmit={handleSubmit}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={doc ? "Ask a question..." : "Select a document to begin..."}
            disabled={!doc || isStreaming}
          />
          <button type="submit" className="send-btn" disabled={!input.trim() || !doc || isStreaming}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M22 2L11 13" />
              <path d="M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </button>
        </form>
        <p className="input-footer">AI can make mistakes. Verify important info.</p>
      </div>

      <style>{`
        .chat-panel {
          height: 100%;
          display: flex;
          flex-direction: column;
          background: transparent;
        }

        .chat-header {
          padding: 12px 24px;
          background: rgba(255, 255, 255, 0.4);
          border-bottom: 1px solid rgba(226, 232, 240, 0.6);
        }

        .doc-indicator {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 12px;
          font-weight: 600;
          color: #64748b;
        }

        .pulse-dot {
          width: 8px;
          height: 8px;
          background: #3b82f6;
          border-radius: 50%;
          box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4);
          animation: pulse-ring 2s infinite;
        }

        @keyframes pulse-ring {
          0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7); }
          70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(59, 130, 246, 0); }
          100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(59, 130, 246, 0); }
        }

        .chat-messages {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .chat-welcome {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          max-width: 400px;
          margin: 0 auto;
          color: #64748b;
        }

        .welcome-icon {
          width: 80px;
          height: 80px;
          background: #eff6ff;
          color: #3b82f6;
          border-radius: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 24px;
        }

        .chat-welcome h3 {
          font-size: 20px;
          font-weight: 800;
          color: #1e293b;
          margin: 0 0 12px 0;
        }

        .chat-welcome p {
          font-size: 14px;
          line-height: 1.6;
          margin-bottom: 24px;
        }

        .suggested-queries {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          justify-content: center;
        }

        .query-pill {
          padding: 8px 16px;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 600;
          color: #3b82f6;
          cursor: pointer;
          transition: all 0.2s;
        }

        .query-pill:hover {
          background: #eff6ff;
          border-color: #3b82f6;
        }

        .message-row {
          display: flex;
          gap: 16px;
          max-width: 85%;
        }

        .message-row.user {
          align-self: flex-end;
          flex-direction: row-reverse;
        }

        .msg-avatar {
          width: 32px;
          height: 32px;
          background: #1e293b;
          color: #fff;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          font-weight: 800;
          flex-shrink: 0;
        }

        .ai-avatar {
          background: #3b82f6;
        }

        .msg-bubble-container {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .msg-bubble {
          padding: 14px 18px;
          border-radius: 18px;
          font-size: 14px;
          line-height: 1.6;
          white-space: pre-wrap;
          box-shadow: 0 2px 4px rgba(0,0,0,0.02);
        }

        .user .msg-bubble {
          background: #3b82f6;
          color: #fff;
          border-top-right-radius: 4px;
        }

        .assistant .msg-bubble {
          background: #fff;
          color: #334155;
          border: 1px solid #e2e8f0;
          border-top-left-radius: 4px;
        }

        .msg-sources {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;
        }

        .source-label {
          font-size: 10px;
          font-weight: 700;
          color: #94a3b8;
          text-transform: uppercase;
        }

        .source-link {
          font-size: 10px;
          font-weight: 700;
          padding: 2px 10px;
          background: #fef3c7;
          color: #92400e;
          border-radius: 12px;
        }

        .typing {
          display: flex;
          gap: 4px;
          align-items: center;
          padding: 16px 20px;
        }

        .typing .dot {
          width: 6px;
          height: 6px;
          background: #cbd5e1;
          border-radius: 50%;
          animation: dot-bounce 1.4s infinite;
        }

        .typing .dot:nth-child(2) { animation-delay: 0.2s; }
        .typing .dot:nth-child(3) { animation-delay: 0.4s; }

        @keyframes dot-bounce {
          0%, 60%, 100% { transform: translateY(0); }
          30% { transform: translateY(-4px); }
        }

        .input-area {
          padding: 20px 24px;
          background: rgba(255, 255, 255, 0.6);
          border-top: 1px solid rgba(226, 232, 240, 0.6);
          backdrop-filter: blur(12px);
        }

        .input-form {
          display: flex;
          gap: 12px;
          background: #fff;
          padding: 8px;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.03);
          transition: border-color 0.2s, box-shadow 0.2s;
        }

        .input-form:focus-within {
          border-color: #3b82f6;
          box-shadow: 0 4px 18px rgba(59, 130, 246, 0.1);
        }

        .input-form textarea {
          flex: 1;
          border: none;
          background: transparent;
          padding: 10px 12px;
          font-size: 14px;
          font-family: inherit;
          resize: none;
          outline: none;
          min-height: 24px;
          max-height: 120px;
        }

        .send-btn {
          width: 44px;
          height: 44px;
          border-radius: 12px;
          border: none;
          background: #3b82f6;
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.2s;
          flex-shrink: 0;
        }

        .send-btn:hover:not(:disabled) {
          background: #2563eb;
          transform: translateY(-1px);
        }

        .send-btn:disabled {
          background: #e2e8f0;
          color: #94a3b8;
          cursor: not-allowed;
        }

        .input-footer {
          font-size: 10px;
          color: #94a3b8;
          text-align: center;
          margin: 8px 0 0 0;
        }
      `}</style>
    </div>
  );
}