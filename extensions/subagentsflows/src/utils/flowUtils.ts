import { type Node } from '@xyflow/react';

export const normalizeText = (text: string): string => {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
};

export const parseOptions = (options: any): string[] => {
  if (Array.isArray(options)) return options;
  if (typeof options === 'string') {
    return options.split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
};

export const getStatusColor = (status: string = 'idle'): string => {
  const colors: Record<string, string> = {
    idle: '#94a3b8',
    running: '#3b82f6',
    completed: '#10b981',
    error: '#ef4444'
  };
  return colors[status] || colors.idle;
};

export const getInDegree = (nodes: Node[], edges: any[]): Map<string, number> => {
  const inDegree = new Map<string, number>();
  nodes.forEach(n => inDegree.set(n.id, 0));
  edges.forEach(e => {
    inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
  });
  return inDegree;
};
