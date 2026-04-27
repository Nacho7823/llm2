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
    <div className="sidebar">
      <div className="sidebar-header">
        <span>Documents</span>
        <button className="refresh-btn" onClick={onRefresh} title="Refresh">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M23 4v6h-6" />
            <path d="M1 20v-6h6" />
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
          </svg>
        </button>
      </div>
      
      <div className="doc-list">
        {docs.length === 0 ? (
          <div className="empty">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <path d="M14 2v6h6" />
            </svg>
            <p>No indexed documents</p>
            <small>Upload a PDF or Markdown to get started</small>
          </div>
        ) : (
          docs.map(doc => (
            <div
              key={doc.path}
              className={`doc-item ${selectedDoc?.path === doc.path ? 'selected' : ''}`}
              onClick={() => onSelect(doc)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
              </svg>
              <div className="doc-info">
                <span className="doc-name">{doc.name}</span>
                <span className="doc-date">{doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : ''}</span>
              </div>
              <button 
                className="delete-btn" 
                onClick={(e) => { e.stopPropagation(); onDelete(doc); }}
                title="Delete"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 6h18" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                  <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>

      <style>{`
        .sidebar {
          width: 280px;
          background: #fff;
          border-right: 1px solid #e2e8f0;
          display: flex;
          flex-direction: column;
        }
        .sidebar-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          border-bottom: 1px solid #e2e8f0;
          font-size: 12px;
          font-weight: 700;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .refresh-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
          border: none;
          background: transparent;
          color: #64748b;
          border-radius: 6px;
          cursor: pointer;
        }
        .refresh-btn:hover {
          background: #f1f5f9;
          color: #3b82f6;
        }
        .doc-list {
          flex: 1;
          overflow-y: auto;
          padding: 8px;
        }
        .empty {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 32px 16px;
          color: #94a3b8;
          text-align: center;
        }
        .empty p {
          margin-top: 12px;
          font-size: 13px;
          font-weight: 600;
        }
        .empty small {
          margin-top: 4px;
          font-size: 11px;
        }
        .doc-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 10px 12px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.15s;
        }
        .doc-item:hover {
          background: #f8fafc;
        }
        .doc-item.selected {
          background: #eff6ff;
          border: 1px solid #bfdbfe;
        }
        .doc-info {
          flex: 1;
          display: flex;
          flex-direction: column;
          min-width: 0;
        }
        .doc-name {
          font-size: 13px;
          font-weight: 600;
          color: #1e293b;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .doc-date {
          font-size: 11px;
          color: #94a3b8;
        }
        .delete-btn {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border: none;
          background: transparent;
          color: #94a3b8;
          border-radius: 4px;
          cursor: pointer;
          opacity: 0;
          transition: all 0.15s;
        }
        .doc-item:hover .delete-btn {
          opacity: 1;
        }
        .delete-btn:hover {
          background: #fef2f2;
          color: #ef4444;
        }
      `}</style>
    </div>
  );
}