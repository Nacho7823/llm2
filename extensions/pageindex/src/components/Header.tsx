interface HeaderProps {
  onIndex: (file: File) => void;
  isLoading: boolean;
  mcpStatus: 'online' | 'offline' | 'loading';
}

export function Header({ onIndex, isLoading, mcpStatus }: HeaderProps) {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onIndex(file);
    }
  };

  return (
    <div className="header">
      <div className="title">
        <div className="logo-container">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6" />
            <path d="M16 13H8" />
            <path d="M16 17H8" />
            <path d="M10 9H8" />
          </svg>
        </div>
        <div className="title-text">
          <h1>PageIndex Admin</h1>
          <div className="mcp-status">
            <span className={`status-dot ${mcpStatus}`}></span>
            {mcpStatus === 'online' ? 'MCP Connected' : mcpStatus === 'loading' ? 'Connecting...' : 'MCP Offline'}
          </div>
        </div>
      </div>
      
      <label className={`upload-btn ${isLoading ? 'loading' : ''}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <path d="M17 8l-5-5-5 5" />
          <path d="M12 3v12" />
        </svg>
        {isLoading ? 'Processing...' : 'Add Document'}
        <input 
          type="file" 
          accept=".pdf,.md" 
          onChange={handleFileChange}
          disabled={isLoading}
          hidden 
        />
      </label>

      <style>{`
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 32px;
          background: rgba(15, 23, 42, 0.8);
          backdrop-filter: blur(20px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          z-index: 100;
        }
        .title {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        .logo-container {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 44px;
          height: 44px;
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
          color: #fff;
          border-radius: 14px;
          box-shadow: 0 8px 16px -4px rgba(59, 130, 246, 0.5);
        }
        .title-text h1 {
          font-size: 18px;
          font-weight: 700;
          color: #f8fafc;
          margin: 0;
          letter-spacing: -0.02em;
        }
        .mcp-status {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: #94a3b8;
          font-weight: 500;
          margin-top: 4px;
        }
        .status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }
        .status-dot.online { 
          background: #10b981; 
          box-shadow: 0 0 12px rgba(16, 185, 129, 0.5); 
        }
        .status-dot.offline { 
          background: #ef4444; 
          box-shadow: 0 0 12px rgba(239, 68, 68, 0.5);
        }
        .status-dot.loading { 
          background: #f59e0b; 
          animation: pulse 1.5s infinite; 
          box-shadow: 0 0 12px rgba(245, 158, 11, 0.5);
        }
        
        @keyframes pulse {
          0% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.9); }
          100% { opacity: 1; transform: scale(1); }
        }

        .upload-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 24px;
          background: #fff;
          color: #0f172a;
          border-radius: 14px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          border: none;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }
        .upload-btn:hover:not(.loading) {
          transform: translateY(-2px);
          box-shadow: 0 12px 20px -8px rgba(0, 0, 0, 0.3);
          background: #f1f5f9;
        }
        .upload-btn.loading {
          opacity: 0.6;
          cursor: not-allowed;
          background: #334155;
          color: #94a3b8;
        }
      `}</style>
    </div>
  );
}