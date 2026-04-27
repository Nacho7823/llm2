import { Handle, Position, type NodeProps } from '@xyflow/react';

export function ChatOutputNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = status === 'running' ? '#3b82f6' : status === 'completed' ? '#10b981' : '#94a3b8';

  return (
    <div
      className={status === 'running' ? 'pulse-animation' : ''}
      style={{
        width: '280px',
        borderRadius: '12px',
        border: selected ? `2px solid #10b981` : `1px solid #10b98144`,
        backgroundColor: '#ffffff',
        boxShadow: selected ? `0 0 0 4px #10b98122, 0 10px 15px -3px rgba(0, 0, 0, 0.1)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        padding: '12px',
        gap: '10px'
      }}
    >
      <style>{`
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 #10b98144; }
          70% { box-shadow: 0 0 0 10px #10b98100; }
          100% { box-shadow: 0 0 0 0 #10b98100; }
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
          backgroundColor: '#10b981',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <svg style={{ height: '18px', width: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: '13px', fontWeight: '800', color: '#1e293b' }}>{data.label || 'Chat Output'}</div>
          <div style={{ fontSize: '9px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>System Result</div>
        </div>
      </div>

      {data.output ? (
        <div style={{ 
          backgroundColor: '#f8fafc', 
          padding: '10px', 
          borderRadius: '8px', 
          border: '1px solid #e2e8f0',
          fontSize: '11px',
          color: '#334155',
          whiteSpace: 'pre-wrap',
          maxHeight: '150px',
          overflowY: 'auto'
        }}>
          {data.output as string}
        </div>
      ) : (
        <div style={{ fontSize: '11px', color: '#94a3b8', fontStyle: 'italic', padding: '10px' }}>
          Waiting for response...
        </div>
      )}
      
      <Handle 
        type="target" 
        position={Position.Left} 
        style={{ width: '10px', height: '10px', background: '#ffffff', border: '3px solid #10b981', left: '-5px' }} 
      />
    </div>
  );
}
