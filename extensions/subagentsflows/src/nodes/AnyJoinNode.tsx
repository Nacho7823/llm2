import { Handle, Position, type NodeProps } from '@xyflow/react';

export function AnyJoinNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = status === 'running' ? '#3b82f6' : status === 'completed' ? '#10b981' : status === 'error' ? '#ef4444' : '#94a3b8';

  return (
    <div
      className={status === 'running' ? 'pulse-animation' : ''}
      style={{
        width: '100px',
        minHeight: '36px',
        borderRadius: '6px',
        border: selected ? `2px solid ${statusColor}` : `1px solid ${statusColor}44`,
        backgroundColor: '#ffffff',
        boxShadow: selected ? `0 0 0 4px ${statusColor}22, 0 4px 6px -1px rgba(0, 0, 0, 0.1)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden'
      }}
    >
      <style>{`
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 ${statusColor}44; }
          70% { box-shadow: 0 0 0 10px ${statusColor}00; }
          100% { box-shadow: 0 0 0 0 ${statusColor}00; }
        }
        .pulse-animation {
          animation: pulse 2s infinite;
        }
      `}</style>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        padding: '6px 8px',
        backgroundColor: selected ? `${statusColor}11` : '#f8fafc',
      }}>
        <div style={{
          height: '24px',
          width: '24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '6px',
          backgroundColor: '#0ea5e9', // Different color for AnyJoin
          color: '#ffffff',
          flexShrink: 0
        }}>
          <svg style={{ height: '14px', width: '14px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '11px', fontWeight: '800', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Any Join</div>
        </div>
      </div>

      <Handle type="target" position={Position.Left} id="a" style={{ width: '8px', height: '8px', background: '#ffffff', border: '2px solid #0ea5e9', left: '-4px', top: '30%' }} />
      <Handle type="target" position={Position.Left} id="b" style={{ width: '8px', height: '8px', background: '#ffffff', border: '2px solid #0ea5e9', left: '-4px', top: '70%' }} />

      <Handle type="source" position={Position.Right} style={{ width: '8px', height: '8px', background: '#ffffff', border: '2px solid #0ea5e9', right: '-4px' }} />
    </div>
  );
}
