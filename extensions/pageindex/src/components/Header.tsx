interface HeaderProps {
  onIndex: (file: File) => void;
  isLoading: boolean;
}

export function Header({ onIndex, isLoading }: HeaderProps) {
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onIndex(file);
    }
  };

  return (
    <div className="header">
      <div className="title">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
          <path d="M16 13H8" />
          <path d="M16 17H8" />
          <path d="M10 9H8" />
        </svg>
        <span>PageIndex Admin</span>
      </div>
      
      <label className="upload-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <path d="M17 8l-5-5-5 5" />
          <path d="M12 3v12" />
        </svg>
        {isLoading ? 'Indexing...' : 'Index Document'}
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
          padding: 12px 20px;
          background: #fff;
          border-bottom: 1px solid #e2e8f0;
        }
        .title {
          display: flex;
          align-items: center;
          gap: 10px;
          color: #1e293b;
          font-size: 16px;
          font-weight: 700;
        }
        .upload-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: #3b82f6;
          color: #fff;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }
        .upload-btn:hover:not(:disabled) {
          background: #2563eb;
        }
        .upload-btn:disabled {
          background: #94a3b8;
          cursor: not-allowed;
        }
      `}</style>
    </div>
  );
}