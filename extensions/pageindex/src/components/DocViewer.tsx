import { useState } from 'react';
import type { TreeNode } from '../App';

interface DocViewerProps {
  tree: TreeNode | null;
  isLoading: boolean;
}

interface TreeItemProps {
  node: TreeNode;
  level: number;
}

function TreeItem({ node, level }: TreeItemProps) {
  const [expanded, setExpanded] = useState(level < 1);
  const hasChildren = node.nodes && node.nodes.length > 0;

  return (
    <div className="tree-item-wrapper">
      <div 
        className={`tree-node-row ${hasChildren ? 'can-expand' : ''}`}
        onClick={() => hasChildren && setExpanded(!expanded)}
        style={{ paddingLeft: `${level * 20 + 16}px` }}
      >
        {hasChildren && (
          <span className={`toggle-btn ${expanded ? 'is-expanded' : ''}`}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </span>
        )}
        <div className="node-content">
          <div className="node-header">
            <span className="node-title">{node.title}</span>
            <div className="node-badges">
              <span className="badge-id">#{node.node_id}</span>
              <span className="badge-pages">p.{node.start_index}-{node.end_index}</span>
            </div>
          </div>
          {node.summary && (
            <p className="node-description">{node.summary}</p>
          )}
        </div>
      </div>
      {hasChildren && expanded && (
        <div className="node-children">
          {node.nodes!.map((child, i) => (
            <TreeItem key={`${child.node_id}-${i}`} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function DocViewer({ tree, isLoading }: DocViewerProps) {
  if (isLoading) {
    return (
      <div className="viewer-state loading">
        <div className="loader"></div>
        <p>Analyzing document structure...</p>
      </div>
    );
  }

  if (!tree) {
    return (
      <div className="viewer-state empty">
        <div className="empty-illustration">
          <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6" />
            <path d="M12 18v-6" />
            <path d="M9 15h6" />
          </svg>
        </div>
        <h3>Select a document</h3>
        <p>Choose an indexed file from the sidebar to view its structure</p>
      </div>
    );
  }

  return (
    <div className="doc-viewer">
      <div className="viewer-header">
        <div className="doc-title-box">
          <span className="doc-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
            </svg>
          </span>
          <h2>{tree.title}</h2>
        </div>
        <div className="doc-stats">
          <span className="stat-pill">Hierarchy View</span>
          <span className="stat-pill">{tree.nodes?.length || 0} Root Nodes</span>
        </div>
      </div>
      <div className="viewer-scroll-area">
        <div className="tree-container">
          <TreeItem node={tree} level={0} />
        </div>
      </div>

      <style>{`
        .doc-viewer {
          height: 100%;
          display: flex;
          flex-direction: column;
          background: transparent;
        }

        .viewer-header {
          padding: 20px 24px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 1px solid rgba(226, 232, 240, 0.6);
          background: rgba(255, 255, 255, 0.4);
        }

        .doc-title-box {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .doc-title-box h2 {
          font-size: 16px;
          font-weight: 700;
          color: #1e293b;
          margin: 0;
        }

        .doc-icon {
          color: #3b82f6;
        }

        .doc-stats {
          display: flex;
          gap: 8px;
        }

        .stat-pill {
          padding: 4px 10px;
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 600;
          color: #64748b;
        }

        .viewer-scroll-area {
          flex: 1;
          overflow-y: auto;
          padding: 12px;
        }

        .tree-container {
          max-width: 900px;
          margin: 0 auto;
        }

        .tree-item-wrapper {
          margin-bottom: 4px;
        }

        .tree-node-row {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 16px;
          border-radius: 12px;
          transition: all 0.2s;
          cursor: pointer;
          position: relative;
        }

        .tree-node-row:hover {
          background: rgba(255, 255, 255, 0.8);
          box-shadow: 0 4px 12px rgba(0,0,0,0.02);
        }

        .toggle-btn {
          margin-top: 2px;
          color: #94a3b8;
          transition: transform 0.2s;
          display: flex;
          align-items: center;
        }

        .toggle-btn.is-expanded {
          transform: rotate(90deg);
          color: #3b82f6;
        }

        .node-content {
          flex: 1;
          min-width: 0;
        }

        .node-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .node-title {
          font-size: 14px;
          font-weight: 600;
          color: #334155;
        }

        .node-badges {
          display: flex;
          gap: 6px;
          flex-shrink: 0;
        }

        .badge-id, .badge-pages {
          font-size: 10px;
          font-weight: 700;
          padding: 2px 8px;
          border-radius: 6px;
          background: #f1f5f9;
          color: #64748b;
        }

        .node-description {
          font-size: 12px;
          color: #64748b;
          line-height: 1.6;
          margin: 4px 0 0 0;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .node-children {
          border-left: 1px dashed #e2e8f0;
          margin-left: 22px;
          padding-left: 4px;
          margin-top: 4px;
        }

        .viewer-state {
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #94a3b8;
          text-align: center;
          padding: 40px;
        }

        .loader {
          width: 40px;
          height: 40px;
          border: 4px solid #f1f5f9;
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: spin 1s cubic-bezier(0.4, 0, 0.2, 1) infinite;
          margin-bottom: 20px;
        }

        @keyframes spin {
          to { transform: rotate(360deg); }
        }

        .empty-illustration {
          opacity: 0.3;
          margin-bottom: 24px;
        }

        .viewer-state h3 {
          font-size: 18px;
          font-weight: 700;
          color: #475569;
          margin: 0 0 8px 0;
        }

        .viewer-state p {
          font-size: 14px;
          max-width: 300px;
          line-height: 1.5;
        }
      `}</style>
    </div>
  );
}