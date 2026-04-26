import { Handle, Position, type NodeProps } from '@xyflow/react';

const statusColors: Record<string, string> = {
  idle: '#94a3b8',
  running: '#3b82f6',
  completed: '#10b981',
  error: '#ef4444'
};

export function AgentNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = statusColors[status] || statusColors.idle;

  return (
    <div 
      className={`agent-node ${status === 'running' ? 'pulse-animation' : ''}`}
      style={{
        width: '300px',
        minHeight: '80px',
        borderRadius: '16px',
        border: selected ? `2px solid ${statusColor}` : `1px solid ${statusColor}44`,
        backgroundColor: '#ffffff',
        boxShadow: selected ? `0 0 0 4px ${statusColor}22, 0 10px 15px -3px rgba(0, 0, 0, 0.1)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
        transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        pointerEvents: 'all',
        cursor: 'pointer',
      }}
    >
      <style>
        {`
          @keyframes pulse {
            0% { box-shadow: 0 0 0 0 ${statusColor}44; }
            70% { box-shadow: 0 0 0 10px ${statusColor}00; }
            100% { box-shadow: 0 0 0 0 ${statusColor}00; }
          }
          @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
          .custom-scrollbar::-webkit-scrollbar {
            width: 4px;
          }
          .custom-scrollbar::-webkit-scrollbar-track {
            background: #f1f5f9;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 4px;
          }
          .custom-scrollbar::-webkit-scrollbar-thumb:hover {
            background: #94a3b8;
          }
          .pulse-animation {
            animation: pulse 2s infinite;
          }
        `}
      </style>
      
      {/* Header Bar */}
      <div 
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px',
          backgroundColor: selected ? `${statusColor}11` : '#f8fafc',
          borderBottom: '1px solid #f1f5f9'
        }}
      >
        <div style={{
          height: '36px',
          width: '36px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '10px',
          backgroundColor: statusColor,
          color: '#ffffff',
          flexShrink: 0
        }}>
          {status === 'running' ? (
            <svg style={{ height: '20px', width: '20px', animation: 'spin 2s linear infinite' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          ) : status === 'completed' ? (
            <svg style={{ height: '20px', width: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <svg style={{ height: '20px', width: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          )}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ 
            fontSize: '14px', 
            fontWeight: '700', 
            color: '#0f172a', 
            whiteSpace: 'nowrap', 
            overflow: 'hidden', 
            textOverflow: 'ellipsis' 
          }}>
            {data.label as string || 'New Agent'}
          </div>
          <div style={{ 
            fontSize: '10px', 
            fontWeight: '600', 
            color: '#64748b', 
            textTransform: 'uppercase', 
            letterSpacing: '0.05em' 
          }}>
            Agent Unit
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div style={{ padding: '12px', flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '9px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase' }}>Role</label>
          <div style={{ 
            fontSize: '11px', 
            fontWeight: '600', 
            color: '#334155', 
            backgroundColor: '#f8fafc', 
            padding: '6px 10px', 
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {data.role as string || 'None'}
          </div>
        </div>
        
        {data.instructions && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '6px', 
            fontSize: '10px', 
            color: '#10b981', 
            fontWeight: '700',
            marginTop: '2px'
          }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#10b981' }}></div>
            Prompt Active
          </div>
        )}
        
        {data.output && (
          <div 
            className="custom-scrollbar"
            style={{ 
              marginTop: '4px',
              padding: '10px',
              backgroundColor: '#f1f5f9',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              fontSize: '11px',
              color: '#1e293b',
              maxHeight: '120px',
              overflowY: 'auto',
              lineHeight: '1.5',
              whiteSpace: 'pre-wrap'
            }}
          >
            <strong style={{ color: '#475569', fontSize: '9px', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>Result</strong>
            {data.output as string}
          </div>
        )}
      </div>

      <Handle 
        type="target" 
        position={Position.Left} 
        style={{ 
          width: '12px', 
          height: '12px', 
          background: '#ffffff', 
          border: '3px solid #3b82f6',
          left: '-6px'
        }} 
      />
      <Handle 
        type="source" 
        position={Position.Right} 
        style={{ 
          width: '12px', 
          height: '12px', 
          background: '#ffffff', 
          border: '3px solid #3b82f6',
          right: '-6px'
        }} 
      />
    </div>
  );
}
