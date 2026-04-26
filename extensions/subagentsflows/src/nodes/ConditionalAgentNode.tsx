import { Handle, Position, type NodeProps } from '@xyflow/react';
import { parseOptions, getStatusColor } from '../utils/flowUtils';

export function ConditionalAgentNode({ data, selected }: NodeProps) {
  const status = (data.status as string) || 'idle';
  const statusColor = getStatusColor(status);
  
  // Parse options
  const options = parseOptions(data.options);

  return (
    <div style={{
      width: '300px',
      borderRadius: '16px',
      border: selected ? `2px solid ${statusColor}` : `1px solid ${statusColor}44`,
      backgroundColor: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      boxShadow: selected ? `0 0 0 4px ${statusColor}22, 0 10px 15px -3px rgba(0, 0, 0, 0.1)` : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
      position: 'relative'
    }}>
      {/* Header */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        gap: '12px', 
        padding: '12px', 
        backgroundColor: '#f8fafc', 
        borderBottom: '1px solid #f1f5f9',
        borderTopLeftRadius: '16px',
        borderTopRightRadius: '16px'
      }}>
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
            {data.label || 'Router Agent'}
          </div>
          <div style={{ fontSize: '10px', fontWeight: '600', color: '#64748b', textTransform: 'uppercase' }}>LLM ROUTER</div>
        </div>
      </div>

      {/* Content Area */}
      <div style={{ padding: '12px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Input Handle Label */}
        <div style={{ position: 'relative' }}>
           <div style={{ fontSize: '9px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase' }}>Input</div>
        </div>

        {/* Routes List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '9px', fontWeight: '800', color: '#94a3b8', textTransform: 'uppercase' }}>Routes</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {options.map((opt, i) => (
              <div 
                key={i} 
                className="route-row"
                style={{ 
                  position: 'relative',
                  padding: '8px 12px', 
                  backgroundColor: data.lastDecision === opt ? '#fdf2f8' : '#f8fafc', 
                  borderRadius: '8px', 
                  border: `1px solid ${data.lastDecision === opt ? '#fbcfe8' : '#e2e8f0'}`,
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                  minHeight: '32px'
                }}
              >
                <span style={{ 
                  fontSize: '11px', 
                  color: data.lastDecision === opt ? '#be185d' : '#475569', 
                  fontWeight: data.lastDecision === opt ? '700' : '600',
                  marginRight: '8px'
                }}>
                  {opt}
                </span>
                
                {/* Source Handle for this route */}
                <Handle 
                  type="source" 
                  position={Position.Right} 
                  id={opt} 
                  style={{ 
                    width: '14px', 
                    height: '14px', 
                    background: data.lastDecision === opt ? '#be185d' : '#ffffff', 
                    border: `3px solid ${data.lastDecision === opt ? '#fbcfe8' : '#ec4899'}`, 
                    right: '-18px', // Positioned relative to the row
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 10,
                    boxShadow: data.lastDecision === opt ? '0 0 10px rgba(190, 24, 93, 0.4)' : 'none',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
                  }} 
                />
              </div>
            ))}
          </div>
        </div>
        
        {data.lastDecision && (
          <div style={{ 
            marginTop: '4px', 
            padding: '8px', 
            backgroundColor: '#f1f5f9', 
            borderRadius: '8px', 
            border: '1px solid #e2e8f0', 
            fontSize: '11px', 
            color: '#1e293b' 
          }}>
            <strong style={{ color: '#be185d', fontSize: '9px', textTransform: 'uppercase', display: 'block', marginBottom: '2px' }}>Decision</strong>
            {data.lastDecision as string}
          </div>
        )}
      </div>

      {/* Single Target Handle (Left) */}
      <Handle 
        type="target" 
        position={Position.Left} 
        style={{ width: '12px', height: '12px', background: '#ffffff', border: '3px solid #ec4899', left: '-6px', top: '50px' }} 
      />
    </div>
  );
}
