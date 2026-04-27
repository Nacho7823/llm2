import type { IndexedDoc } from '../App';

interface SidebarProps {
  docs: IndexedDoc[];
  selectedDoc: IndexedDoc | null;
  onSelect: (doc: IndexedDoc) => void;
  onDelete: (doc: IndexedDoc) => void;
  onRefresh: () => void;
}

export function Sidebar({ docs, selectedDoc, onSelect, onDelete, onRefresh }: SidebarProps) {
  return (
    <aside className="sidebar">
      <div className="sidebar-inner">
        <div className="sidebar-header">
          <h2>Documents</h2>
          <button className="refresh-btn" onClick={onRefresh} title="Refresh">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M23 4v6h-6" />
              <path d="M1 20v-6h6" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
          </button>
        </div>
        
        <div className="doc-list">
          {docs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <path d="M14 2v6h6" />
                  <circle cx="12" cy="13" r="3" />
                  <path d="M12 16v2" />
                </svg>
              </div>
              <h3>No documents yet</h3>
              <p>Upload a file to start indexing</p>
            </div>
          ) : (
            <div className="docs-grid">
              {docs.map(doc => (
                <div
                  key={doc.path}
                  className={`doc-card ${selectedDoc?.path === doc.path ? 'active' : ''}`}
                  onClick={() => onSelect(doc)}
                >
                  <div className="doc-icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path d="M14 2v6h6" />
                    </svg>
                  </div>
                  <div className="doc-details">
                    <span className="doc-name">{doc.name}</span>
                    <span className="doc-meta">
                      {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : 'Unknown date'}
                    </span>
                  </div>
                  <button 
                    className="action-btn delete" 
                    onClick={(e) => { e.stopPropagation(); onDelete(doc); }}
                    title="Delete index"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M3 6h18" />
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        .sidebar {
          width: 320px;
          display: flex;
          flex-direction: column;
        }
        
        .sidebar-inner {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: rgba(30, 41, 59, 0.4);
          backdrop-filter: blur(20px);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 24px;
          overflow: hidden;
        }

        .sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .sidebar-header h2 {
          font-size: 13px;
          font-weight: 700;
          color: #94a3b8;
          text-transform: uppercase;
          letter-spacing: 0.1em;
          margin: 0;
        }

        .refresh-btn {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          background: rgba(255, 255, 255, 0.05);
          color: #94a3b8;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .refresh-btn:hover {
          background: rgba(255, 255, 255, 0.1);
          color: #fff;
          transform: rotate(180deg);
        }

        .doc-list {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
        }

        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 60px 20px;
          text-align: center;
          color: #64748b;
        }

        .empty-icon {
          margin-bottom: 20px;
          color: #3b82f6;
          opacity: 0.6;
        }

        .empty-state h3 {
          font-size: 16px;
          font-weight: 600;
          color: #f1f5f9;
          margin: 0 0 8px 0;
        }

        .empty-state p {
          font-size: 13px;
          margin: 0;
          line-height: 1.5;
        }

        .docs-grid {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .doc-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 14px;
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          position: relative;
        }

        .doc-card:hover {
          background: rgba(255, 255, 255, 0.05);
          border-color: rgba(255, 255, 255, 0.1);
          transform: translateY(-2px);
        }

        .doc-card.active {
          background: rgba(59, 130, 246, 0.1);
          border-color: rgba(59, 130, 246, 0.4);
          box-shadow: 0 8px 24px -8px rgba(59, 130, 246, 0.4);
        }

        .doc-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 40px;
          height: 40px;
          background: rgba(255, 255, 255, 0.05);
          color: #94a3b8;
          border-radius: 12px;
          transition: all 0.3s;
        }

        .doc-card.active .doc-icon {
          background: #3b82f6;
          color: #fff;
        }

        .doc-details {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .doc-name {
          font-size: 14px;
          font-weight: 600;
          color: #f8fafc;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .doc-meta {
          font-size: 11px;
          color: #64748b;
          margin-top: 4px;
        }

        .action-btn {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          border: none;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          opacity: 0;
          transition: all 0.3s;
        }

        .doc-card:hover .action-btn {
          opacity: 1;
        }

        .action-btn.delete {
          background: rgba(239, 68, 68, 0.1);
          color: #ef4444;
        }

        .action-btn.delete:hover {
          background: #ef4444;
          color: #fff;
          transform: scale(1.1);
        }
      `}</style>
    </aside>
  );
}