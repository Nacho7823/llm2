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
  const [expanded, setExpanded] = useState(level < 2);
  const hasChildren = node.nodes && node.nodes.length > 0;

  return (
    <div className="tree-item">
      <div 
        className="tree-node"
        onClick={() => hasChildren && setExpanded(!expanded)}
        style={{ paddingLeft: `${level * 16 + 12}px` }}
      >
        {hasChildren && (
          <span className={`expand-icon ${expanded ? 'expanded' : ''}`}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </span>
        )}
        <span className="node-title">{node.title}</span>
        {node.summary && (
          <span className="node-summary">{node.summary.slice(0, 80)}...</span>
        )}
        <div className="node-meta">
          <span className="node-id">ID: {node.node_id}</span>
          <span className="node-range">p.{node.start_index}-{node.end_index}</span>
        </div>
      </div>
      {hasChildren && expanded && (
        <div className="tree-children">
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
      <div className="viewer-loading">
        <div className="spinner" />
        <p>Loading tree structure...</p>
      </div>
    );
  }

  if (!tree) {
    return (
      <div className="viewer-empty">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6" />
          <path d="M12 18v-6" />
          <path d="M9 15h6" />
        </svg>
        <p>No document selected</p>
        <small>Select a document from the sidebar or upload a new one</small>
      </div>
    );
  }

  return (
    <div className="viewer">
      <div className="tree-header">
        <h3>{tree.title}</h3>
        <div className="tree-stats">
          <span>{tree.start_index}-{tree.end_index} pages</span>
        </div>
      </div>
      <div className="tree-content">
        <TreeItem node={tree} level={0} />
        {tree.nodes?.map((child, i) => (
          <TreeItem key={`${child.node_id}-${i}`} node={child} level={1} />
        ))}
      </div>

      <style>{`
        .viewer {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }
        .viewer-loading, .viewer-empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #94a3b8;
          gap: 12px;
        }
        .spinner {
          width: 32px;
          height: 32px;
          border: 3px solid #e2e8f0;
          border-top-color: #3b82f6;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .viewer-empty p {
          font-size: 14px;
          font-weight: 600;
          color: #64748b;
        }
        .viewer-empty small {
          font-size: 12px;
        }
        .tree-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          border-bottom: 1px solid #f1f5f9;
        }
        .tree-header h3 {
          font-size: 14px;
          font-weight: 700;
          color: #1e293b;
        }
        .tree-stats {
          font-size: 11px;
          color: #94a3b8;
        }
        .tree-content {
          flex: 1;
          overflow-y: auto;
          padding: 8px 0;
        }
        .tree-item {
          width: 100%;
        }
        .tree-node {
          display: flex;
          align-items: flex-start;
          gap: 8px;
          padding: 8px 12px;
          cursor: pointer;
          transition: background 0.1s;
        }
        .tree-node:hover {
          background: #f8fafc;
        }
        .expand-icon {
          display: flex;
          align-items: center;
          color: #94a3b8;
          transition: transform 0.15s;
          flex-shrink: 0;
          margin-top: 2px;
        }
        .expand-icon.expanded {
          transform: rotate(90deg);
        }
        .node-title {
          font-size: 13px;
          font-weight: 600;
          color: #1e293b;
          flex-shrink: 0;
        }
        .node-summary {
          flex: 1;
          font-size: 11px;
          color: #94a3b8;
          line-height: 1.4;
        }
        .node-meta {
          display: flex;
          gap: 8px;
          flex-shrink: 0;
        }
        .node-id, .node-range {
          font-size: 10px;
          padding: 2px 6px;
          border-radius: 4px;
          background: #f1f5f9;
          color: #64748b;
        }
      `}</style>
    </div>
  );
}