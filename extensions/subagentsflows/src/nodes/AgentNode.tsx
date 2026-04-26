import { Handle, Position, type NodeProps } from '@xyflow/react';

export function AgentNode({ data, selected }: NodeProps) {
  return (
    <div 
      className="agent-node-container"
      style={{
        minWidth: '220px',
        borderRadius: '12px',
        border: selected ? '2px solid #3b82f6' : '1px solid #e2e8f0',
        backgroundColor: '#ffffff',
        boxShadow: selected ? '0 0 0 4px rgba(59, 130, 246, 0.1), 0 4px 6px -1px rgba(0, 0, 0, 0.1)' : '0 1px 3px rgba(0, 0, 0, 0.1)',
        transition: 'all 0.2s ease',
        pointerEvents: 'all',
        cursor: 'pointer'
      }}
    >
      {/* Header */}
      <div 
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          padding: '12px',
          borderBottom: '1px solid #f1f5f9',
          backgroundColor: selected ? '#eff6ff' : '#f8fafc',
          borderTopLeftRadius: '10px',
          borderTopRightRadius: '10px'
        }}
      >
        <div style={{
          height: '32px',
          width: '32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '8px',
          backgroundColor: selected ? '#3b82f6' : '#94a3b8',
          color: '#ffffff'
        }}>
          <svg style={{ height: '18px', width: '18px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {data.label as string || 'New Agent'}
          </div>
          <div style={{ fontSize: '10px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.025em' }}>
            Agent Unit
          </div>
        </div>
      </div>

      {/* Body */}
      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div>
          <label style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Active Role</label>
          <div style={{ 
            marginTop: '4px', 
            fontSize: '12px', 
            fontWeight: '500', 
            color: '#334155', 
            backgroundColor: '#f1f5f9', 
            padding: '4px 8px', 
            borderRadius: '4px', 
            border: '1px solid #e2e8f0',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}>
            {data.role as string || 'Not configured'}
          </div>
        </div>
        
        {data.instructions && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '10px', color: '#16a34a', fontWeight: '600' }}>
            <svg style={{ height: '12px', width: '12px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
            </svg>
            Prompt Configured
          </div>
        )}
      </div>

      <Handle 
        type="target" 
        position={Position.Left} 
        style={{ width: '10px', height: '10px', background: '#94a3b8', border: '2px solid #ffffff' }} 
      />
      <Handle 
        type="source" 
        position={Position.Right} 
        style={{ width: '10px', height: '10px', background: '#94a3b8', border: '2px solid #ffffff' }} 
      />
    </div>
  );
}
