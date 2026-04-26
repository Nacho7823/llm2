import React from 'react';

export const SidebarSection = ({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) => (
  <div className="mb-6 last:mb-0">
    <div className="flex justify-between items-center mb-3">
      <span className="text-[10px] font-bold text-[var(--text)] uppercase tracking-wider">{title}</span>
      {action}
    </div>
    {children}
  </div>
);

export const Slider = ({ label, value, min, max, step, onChange }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void }) => (
  <div className="mb-4">
    <div className="flex justify-between text-xs mb-1.5 font-medium">
      <span className="text-[var(--text)]">{label}</span>
      <span className="text-[var(--accent)] font-mono">{value}</span>
    </div>
    <input 
      type="range" 
      min={min} 
      max={max} 
      step={step} 
      value={value} 
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="w-full h-1 bg-[var(--border)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
    />
  </div>
);
