import React from 'react';
import { SidebarField } from './SidebarUI';

interface ResultsTabProps {
  localData: any;
}

export const ResultsTab: React.FC<ResultsTabProps> = ({ localData }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <SidebarField label="Execution Output" backgroundColor="#f8fafc">
        <div style={{ 
          fontSize: '13px', 
          color: '#1e293b', 
          lineHeight: '1.6', 
          whiteSpace: 'pre-wrap',
          backgroundColor: '#ffffff',
          padding: '12px',
          borderRadius: '8px',
          border: '1px solid #f1f5f9'
        }}>
          {localData.status === 'running' ? 'Ejecutando...' : (localData.output || '(No ejecutado)')}
        </div>
      </SidebarField>

      {localData.lastDecision && (
        <SidebarField label="Routing Decision" backgroundColor="#fdf2f8" color="#be185d">
          <div style={{ 
            fontSize: '13px', 
            fontWeight: '700',
            color: '#be185d', 
            backgroundColor: '#ffffff',
            padding: '10px 14px',
            borderRadius: '8px',
            display: 'inline-block',
            border: '1px solid #fbcfe8'
          }}>
            {localData.lastDecision}
          </div>
        </SidebarField>
      )}

      {localData.rawResponse && (
        <SidebarField label="Raw LLM Response">
          <div style={{ 
            fontSize: '11px', 
            fontFamily: 'monospace',
            color: '#64748b', 
            backgroundColor: '#f1f5f9',
            padding: '14px',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            maxHeight: '200px',
            overflowY: 'auto'
          }}>
            {localData.rawResponse}
          </div>
        </SidebarField>
      )}
    </div>
  );
};
