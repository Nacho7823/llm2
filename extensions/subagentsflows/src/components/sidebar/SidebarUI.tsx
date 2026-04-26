import React from 'react';

interface SidebarTabProps {
  active: boolean;
  onClick: () => void;
  label: string;
}

export const SidebarTab: React.FC<SidebarTabProps> = ({ active, onClick, label }) => (
  <button
    onClick={onClick}
    style={{
      flex: 1,
      padding: '8px',
      border: 'none',
      borderRadius: '8px',
      backgroundColor: active ? '#ffffff' : 'transparent',
      boxShadow: active ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
      fontSize: '11px',
      fontWeight: '700',
      color: active ? '#0f172a' : '#64748b',
      cursor: 'pointer',
      transition: 'all 0.2s'
    }}
  >
    {label}
  </button>
);

interface SidebarFieldProps {
  label: string;
  children: React.ReactNode;
  color?: string;
  backgroundColor?: string;
}

export const SidebarField: React.FC<SidebarFieldProps> = ({ label, children, color = '#94a3b8', backgroundColor }) => (
  <div style={{ 
    display: 'flex', 
    flexDirection: 'column', 
    gap: '8px',
    backgroundColor: backgroundColor,
    padding: backgroundColor ? '16px' : '0',
    borderRadius: backgroundColor ? '16px' : '0',
    border: backgroundColor ? '1px solid rgba(0,0,0,0.05)' : 'none'
  }}>
    <label style={{ 
      fontSize: '10px', 
      fontWeight: '800', 
      color: color, 
      textTransform: 'uppercase', 
      paddingLeft: '4px',
      letterSpacing: '0.05em'
    }}>
      {label}
    </label>
    {children}
  </div>
);
