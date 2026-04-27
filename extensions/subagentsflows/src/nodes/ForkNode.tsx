import { Handle, Position, type NodeProps } from '@xyflow/react';

const statusColors: Record<string, string> = {
  idle: '#94a3b8',
  running: '#3b82f6',
  completed: '#10b981',
  error: '#ef4444'
};

export function ForkNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = statusColors[status] || statusColors.idle;

  return (
    <div
      className={status === 'running' ? 'pulse-animation' : ''}
      style={{
        width: '120px',
        minHeight: '40px',
        borderRadius: '10px',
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
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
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
          backgroundColor: '#8b5cf6',
          color: '#ffffff',
          flexShrink: 0
        }}>
          <svg style={{ height: '14px', width: '14px', animation: status === 'running' ? 'spin 1s linear infinite' : 'none' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
          </svg>
        </div>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '11px', fontWeight: '800', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Fork</div>
        </div>
      </div>

      <Handle type="target" position={Position.Left} style={{ width: '8px', height: '8px', background: '#ffffff', border: '2px solid #8b5cf6', left: '-4px' }} />
      <Handle type="source" position={Position.Right} id="a" style={{ width: '8px', height: '8px', background: '#ffffff', border: '2px solid #8b5cf6', right: '-4px', top: '30%' }} />
      <Handle type="source" position={Position.Right} id="b" style={{ width: '8px', height: '8px', background: '#ffffff', border: '2px solid #8b5cf6', right: '-4px', top: '70%' }} />
    </div>
  );
}