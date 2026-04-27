import { Handle, Position, type NodeProps } from '@xyflow/react';

export function ChatInputNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = status === 'running' ? '#3b82f6' : status === 'completed' ? '#10b981' : '#94a3b8';

  return (
    <div
      className={status === 'running' ? 'pulse-animation' : ''}
      style={{
        width: '180px',
        borderRadius: '12px',
        border: selected ? `2px solid #3b82f6` : `1px solid #3b82f644`,
        backgroundColor: '#ffffff',
        boxShadow: selected ? `0 0 0 4px #3b82f622, 0 10px 15px -3px rgba(0, 0, 0, 0.1)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        padding: '12px',
        gap: '8px'
      }}
    >
      <style>{`
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 #3b82f644; }
          70% { box-shadow: 0 0 0 10px #3b82f600; }
          100% { box-shadow: 0 0 0 0 #3b82f600; }
        }
        .pulse-animation {
          animation: pulse 2s infinite;
        }
      `}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          height: '32px',
          width: '32px',
          borderRadius: '8px',
          backgroundColor: '#3b82f6',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <svg style={{ height: '18px', width: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b' }}>{data.label || 'Chat Input'}</div>
          <div style={{ fontSize: '9px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>User Entry</div>
        </div>
      </div>
      
      <Handle 
        type="source" 
        position={Position.Right} 
        style={{ width: '10px', height: '10px', background: '#ffffff', border: '3px solid #3b82f6', right: '-5px' }} 
      />
    </div>
  );
}
