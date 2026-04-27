import React from 'react';
import { SidebarField } from './SidebarUI';

interface ConfigTabProps {
  nodeType: string;
  localData: any;
  handleInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
}

export const ConfigTab: React.FC<ConfigTabProps> = ({ nodeType, localData, handleInputChange }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <SidebarField label="Name">
        <input
          type="text"
          name="label"
          value={localData.label || ''}
          onChange={handleInputChange}
          style={inputStyle}
        />
      </SidebarField>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
        <input
          type="checkbox"
          id="allowLoops"
          name="allowLoops"
          checked={!!localData.allowLoops}
          onChange={(e) => {
            handleInputChange({
              target: { name: 'allowLoops', value: e.target.checked }
            } as any);
          }}
          style={{ width: '16px', height: '16px', cursor: 'pointer' }}
        />
        <label htmlFor="allowLoops" style={{ fontSize: '13px', fontWeight: '700', color: '#475569', cursor: 'pointer' }}>
          Allow Re-execution (Loops)
        </label>
      </div>

      {nodeType === 'agent' && (
        <>
          <SidebarField label="Role">
            <input
              type="text"
              name="role"
              value={localData.role || ''}
              onChange={handleInputChange}
              style={inputStyle}
              placeholder="e.g. Image Classifier"
            />
          </SidebarField>

          <SidebarField label="Instructions">
            <textarea
              name="instructions"
              value={localData.instructions || ''}
              onChange={handleInputChange}
              rows={10}
              style={textareaStyle}
            />
          </SidebarField>
        </>
      )}

      {nodeType === 'conditionalAgent' && (
        <>
          <SidebarField label="Current Routes" backgroundColor="#fdf2f8" color="#be185d">
            <input
              type="text"
              name="options"
              value={localData.options || ''}
              onChange={handleInputChange}
              style={{...inputStyle, borderColor: '#fbcfe8'}}
              placeholder="e.g. Auto, Camion"
            />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
              {(typeof localData.options === 'string' ? localData.options.split(',') : []).map((opt: string, i: number) => (
                opt.trim() && (
                  <span key={i} style={{ padding: '4px 8px', backgroundColor: '#ffffff', border: '1px solid #fbcfe8', borderRadius: '6px', fontSize: '10px', color: '#be185d', fontWeight: '700' }}>
                    {opt.trim()}
                  </span>
                )
              ))}
            </div>
          </SidebarField>

          <SidebarField label="Routing Strategy">
            <textarea
              name="instructions"
              value={localData.instructions || ''}
              onChange={handleInputChange}
              rows={8}
              style={{...textareaStyle, fontFamily: '"Fira Code", monospace'}}
            />
            <div style={{ padding: '12px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', marginTop: '4px' }}>
              <div style={{ fontSize: '9px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', marginBottom: '8px' }}>Output Protocol (Auto-Enforced)</div>
              <code style={{ fontSize: '10px', color: '#0f172a', display: 'block', backgroundColor: '#ffffff', padding: '8px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                DECISION: [Option]<br/>
                MESSAGE: [Content]
              </code>
            </div>
          </SidebarField>
        </>
      )}

      {['fork', 'join', 'condition', 'input'].includes(nodeType) && (
         <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0' }}>
           <p style={{ margin: 0, fontSize: '12px', color: '#64748b', lineHeight: '1.5' }}>
             {nodeType === 'input' ? 'Entry point of the workflow. Connect this to the first node you want to execute.' : 'This is a logic node. It processes input based on the flow rules.'}
           </p>
         </div>
      )}
    </div>
  );
};

const inputStyle = {
  padding: '10px 14px',
  borderRadius: '10px',
  border: '1px solid #e2e8f0',
  fontSize: '13px',
  outline: 'none',
  backgroundColor: '#ffffff',
  color: '#0f172a'
};

const textareaStyle = {
  padding: '12px 14px',
  borderRadius: '10px',
  border: '1px solid #e2e8f0',
  fontSize: '12px',
  fontFamily: 'inherit',
  outline: 'none',
  backgroundColor: '#ffffff',
  lineHeight: '1.5',
  resize: 'none' as const
};
