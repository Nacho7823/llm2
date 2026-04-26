import { Handle, Position, type NodeProps } from '@xyflow/react';

const statusColors: Record<string, string> = {
  idle: '#94a3b8',
  running: '#3b82f6',
  completed: '#10b981',
  error: '#ef4444'
};

export function ConditionalAgentNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = statusColors[status] || statusColors.idle;
  const options = Array.isArray(data.options) ? data.options : (typeof data.options === 'string' ? (data.options as string).split(',').map(s => s.trim()) : ['True', 'False']);

  return (
    <div style={{
      width: '300px',
      borderRadius: '16px',
      border: selected ? `2px solid ${statusColor}` : `1px solid ${statusColor}44`,
      backgroundColor: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden',
      boxShadow: selected ? `0 0 0 4px ${statusColor}22, 0 10px 15px -3px rgba(0, 0, 0, 0.1)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px', backgroundColor: '#f8fafc', borderBottom: '1px solid #f1f5f9' }}>
        <div style={{ 
          height: '36px', 
          width: '36px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          borderRadius: '10px', 
          backgroundColor: '#ec4899', 
          color: '#ffffff',
          flexShrink: 0
        }}>
          <svg style={{ height: '20px', width: '20px' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {data.label || 'Condition Agent'}
          </div>
          <div style={{ fontSize: '10px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>LLM ROUTER</div>
        </div>
      </div>

      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ fontSize: '9px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase' }}>Available Routes</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
          {options.map((opt, i) => (
            <div key={i} style={{ 
              padding: '4px 8px', 
              backgroundColor: data.output === opt ? '#fdf2f8' : '#f8fafc', 
              borderRadius: '6px', 
              fontSize: '10px', 
              color: data.output === opt ? '#be185d' : '#475569', 
              fontWeight: data.output === opt ? '700' : '500',
              border: `1px solid ${data.output === opt ? '#fbcfe8' : '#e2e8f0'}`,
              transition: 'all 0.2s'
            }}>
              {opt}
            </div>
          ))}
        </div>
        
        {data.output && (
          <div style={{ 
            marginTop: '4px', 
            padding: '8px', 
            backgroundColor: '#f1f5f9', 
            borderRadius: '8px', 
            border: '1px solid #e2e8f0', 
            fontSize: '11px', 
            color: '#1e293b' 
          }}>
            <strong style={{ color: '#be185d', fontSize: '9px', textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>Last Decision</strong>
            {data.output as string}
          </div>
        )}
      </div>

      <Handle 
        type="target" 
        position={Position.Left} 
        style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #ec4899', left: '-6px' }} 
      />

      {options.map((opt, i) => (
        <div key={i} style={{ position: 'relative', height: '0px' }}>
          <Handle 
            type="source" 
            position={Position.Right} 
            id={opt} 
            style={{ 
              width: '12px', 
              height: '12px', 
              background: '#ffffff', 
              border: `3px solid ${data.output === opt ? '#be185d' : '#ec4899'}`, 
              right: '-6px', 
              top: `${((i + 1) / (options.length + 1)) * 100 * 3}px`, // Simple vertical distribution
              transform: 'translateY(-50%)',
              transition: 'border-color 0.2s'
            }} 
          />
          <div style={{
            position: 'absolute',
            right: '12px',
            top: `${((i + 1) / (options.length + 1)) * 100 * 3}px`,
            transform: 'translateY(-50%)',
            fontSize: '9px',
            fontWeight: '700',
            color: data.output === opt ? '#be185d' : '#94a3b8',
            pointerEvents: 'none',
            whiteSpace: 'nowrap'
          }}>
            {opt}
          </div>
        </div>
      ))}
      
      {/* Spacer to give room for labels if many handles */}
      <div style={{ height: `${options.length * 20}px`, minHeight: '10px' }}></div>
    </div>
  );
}
