import { type Node, type Edge } from '@xyflow/react';
import { getInDegree, normalizeText } from './flowUtils';

export type ExecutionStatus = 'idle' | 'running' | 'completed' | 'error' | 'skipped';

export interface ExecutionResult {
  nodeId: string;
  status: ExecutionStatus;
  output?: string;
  routingDecision?: string | null;
  rawResponse?: string | null;
}

export interface FlowExecutionCallbacks {
  onNodeStatusChange: (nodeId: string, status: ExecutionStatus) => void;
  onNodeOutput: (nodeId: string, result: ExecutionResult) => void;
  onProgress: (message: string) => void;
}

interface SkipQueueItem {
  target: string;
  source: string;
}

export class FlowOrchestrator {
  private nodes: Node[];
  private edges: Edge[];
  private callApi: (method: string, args: any) => Promise<any>;
  private callbacks: FlowExecutionCallbacks;
  private parentOutputs: Map<string, Map<string, string>>;
  private processedCount: Map<string, number>;
  private skippedNodes: Set<string>;
  private nodeOutputs: Map<string, string>;
  private executedCount: Map<string, number>;
  private isPaused: boolean = false;
  private isStopped: boolean = false;

  constructor(
    nodes: Node[],
    edges: Edge[],
    callApi: (method: string, args: any) => Promise<any>,
    callbacks: FlowExecutionCallbacks
  ) {
    this.nodes = nodes;
    this.edges = edges;
    this.callApi = callApi;
    this.callbacks = callbacks;
    this.parentOutputs = new Map();
    this.processedCount = new Map();
    this.skippedNodes = new Set();
    this.nodeOutputs = new Map();
    this.executedCount = new Map();
  }

  pause() {
    this.isPaused = true;
  }

  resume() {
    this.isPaused = false;
  }

  stop() {
    this.isStopped = true;
  }

  async execute(): Promise<void> {
    this.callbacks.onProgress("Initializing flow execution...");
    
    const inDegree = getInDegree(this.nodes, this.edges);
    this.callbacks.onProgress(`Found ${this.nodes.length} nodes and ${this.edges.length} edges`);

    // Initialize tracking maps
    this.nodes.forEach(n => {
      this.parentOutputs.set(n.id, new Map());
      this.processedCount.set(n.id, 0);
      this.executedCount.set(n.id, 0);
    });

    // Find start nodes
    const startNodes = this.nodes.filter(n => n.type === 'input' || n.type === 'chatInput');
    let queue: string[] = startNodes.map(n => n.id);

    if (queue.length === 0) {
      const roots = this.nodes.filter(n => 
        (inDegree.get(n.id) || 0) === 0 || 
        (n.data?.label && (n.data.label.toLowerCase().includes('start') || n.data.label.toLowerCase().includes('input')))
      );
      queue.push(...roots.map(n => n.id));
      this.callbacks.onProgress("Using fallback start detection");
    }

    if (queue.length === 0) {
      this.callbacks.onProgress("ERROR: No start nodes found!");
      return;
    }

    // Compute reachability
    const reachable = new Set<string>();
    const walk = (id: string) => {
      if (reachable.has(id)) return;
      reachable.add(id);
      this.edges.filter(e => e.source === id).forEach(e => walk(e.target));
    };
    queue.forEach(id => walk(id));

    this.nodes.forEach(n => {
      if (!reachable.has(n.id)) this.skippedNodes.add(n.id);
    });

    this.callbacks.onProgress(`Starting execution. Queue: ${queue.join(', ')}`);

    // Main execution loop
    while (queue.length > 0 && !this.isStopped) {
      if (this.isPaused) {
        await new Promise(r => setTimeout(r, 200));
        continue;
      }
      const nodeId = queue.shift()!;
      
      if (this.skippedNodes.has(nodeId)) {
        this.callbacks.onProgress(`Skipping node: ${nodeId}`);
        continue;
      }

      const node = this.nodes.find(n => n.id === nodeId);
      if (!node) {
        this.callbacks.onProgress(`Node not found: ${nodeId}`);
        continue;
      }

      await this.executeNode(node, inDegree, queue);
    }

    this.callbacks.onProgress("Flow execution completed");
  }

  private async executeNode(node: Node, inDegree: Map<string, number>, queue: string[]): Promise<void> {
    const nodeId = node.id;
    this.callbacks.onNodeStatusChange(nodeId, 'running');
    
    // Increment execution count and reset processedCount for potential loops
    this.executedCount.set(nodeId, (this.executedCount.get(nodeId) || 0) + 1);
    this.processedCount.set(nodeId, 0);

    const collectedInputs = Array.from(this.parentOutputs.get(nodeId)!.values())
      .filter(val => val !== undefined && val !== null && val !== "")
      .join("\n\n---\n\n");

    let output = "";
    let routingDecision: string | null = null;
    let rawResponse: string | null = null;

    try {
      if (node.type === 'agent') {
        const result = await this.executeAgentNode(node, collectedInputs);
        output = result.output;
      } else if (node.type === 'fork') {
        output = collectedInputs;
      } else if (node.type === 'join' || node.type === 'anyJoin') {
        output = collectedInputs;
      } else if (node.type === 'condition') {
        const isTrue = /^(yes|true|1|si)$/i.test(collectedInputs.trim());
        output = isTrue ? "TRUE" : "FALSE";
        routingDecision = isTrue ? 'true' : 'false';
      } else if (node.type === 'conditionalAgent') {
        const result = await this.executeConditionalAgentNode(node, collectedInputs);
        output = result.output;
        routingDecision = result.routingDecision;
        rawResponse = result.rawResponse;
      } else if (node.type === 'chatInput' || node.type === 'chatOutput') {
        output = collectedInputs;
      } else {
        output = node.data.label || "";
      }

      this.nodeOutputs.set(nodeId, output);
      
      const executionResult: ExecutionResult = {
        nodeId,
        status: 'completed',
        output,
        routingDecision,
        rawResponse
      };
      
      this.callbacks.onNodeOutput(nodeId, executionResult);
      this.callbacks.onNodeStatusChange(nodeId, 'completed');

    } catch (error) {
      this.callbacks.onProgress(`Error in node ${nodeId}: ${error}`);
      this.callbacks.onNodeStatusChange(nodeId, 'error');
      return;
    }

    // Process outgoing edges
    const outgoingEdges = this.edges.filter(e => e.source === nodeId);
    const validEdges = outgoingEdges.filter(e => {
      if (node.type === 'condition' || node.type === 'conditionalAgent') {
        return e.sourceHandle === routingDecision;
      }
      return true;
    });

    const invalidEdges = outgoingEdges.filter(e => {
      if (node.type === 'condition' || node.type === 'conditionalAgent') {
        return e.sourceHandle !== routingDecision;
      }
      return false;
    });

    // Handle valid paths
    for (const edge of validEdges) {
      const childId = edge.target;
      this.parentOutputs.get(childId)!.set(nodeId, output);
      const currentCount = (this.processedCount.get(childId) || 0) + 1;
      this.processedCount.set(childId, currentCount);
      
      const childNode = this.nodes.find(n => n.id === childId);
      if (!childNode) continue;

      const hasExecuted = (this.executedCount.get(childId) || 0) > 0;
      const allowLoops = !!childNode.data?.allowLoops || childNode.type === 'anyJoin';

      if (hasExecuted && !allowLoops) {
        this.callbacks.onProgress(`⏭️ Skipping re-execution of node ${childId} (loops disabled)`);
        continue;
      }

      if (childNode.type === 'anyJoin') {
        if (!queue.includes(childId)) {
          this.callbacks.onProgress(`✅ Queuing AnyJoin: ${childId}`);
          queue.push(childId);
        }
      } else if (currentCount >= (inDegree.get(childId) || 0)) {
        if (!queue.includes(childId)) {
          this.callbacks.onProgress(`✅ Queuing Node: ${childId} (${currentCount}/${inDegree.get(childId)})`);
          queue.push(childId);
        }
      }
    }

    // Handle skipped paths
    const skipQueue: SkipQueueItem[] = invalidEdges.map(e => ({ target: e.target, source: nodeId }));
    while (skipQueue.length > 0) {
      const { target: skipId, source: prevId } = skipQueue.shift()!;
      
      this.parentOutputs.get(skipId)!.set(prevId, "");
      const currentCount = (this.processedCount.get(skipId) || 0) + 1;
      this.processedCount.set(skipId, currentCount);

      const skipNode = this.nodes.find(n => n.id === skipId);
      if (!skipNode) continue;

      const hasExecuted = (this.executedCount.get(skipId) || 0) > 0;
      const allowLoops = !!skipNode.data?.allowLoops;

      if (hasExecuted && !allowLoops) continue;

      if (skipNode.type !== 'join' && skipNode.type !== 'anyJoin') {
        if (!this.skippedNodes.has(skipId)) {
          this.skippedNodes.add(skipId);
          this.callbacks.onNodeStatusChange(skipId, 'idle');
          
          const furtherEdges = this.edges.filter(e => e.source === skipId);
          furtherEdges.forEach(e => skipQueue.push({ target: e.target, source: skipId }));
        }
      } else if (skipNode.type === 'join' || skipNode.type === 'anyJoin') {
        if (skipNode.type === 'anyJoin') {
          if (currentCount >= (inDegree.get(skipId) || 0)) {
            if (!queue.includes(skipId)) {
              queue.push(skipId);
            }
          }
        } else if (currentCount >= (inDegree.get(skipId) || 0)) {
          if (!queue.includes(skipId)) {
            queue.push(skipId);
          }
        }
      }
    }

    // Visual delay
    await new Promise(r => setTimeout(r, 100));
  }

  private async executeAgentNode(node: Node, collectedInputs: string): Promise<{ output: string }> {
    const messages = [
      { role: 'system' as const, content: `Role: ${node.data.role}. Instructions: ${node.data.instructions}` },
      { role: 'user' as const, content: collectedInputs || "Start processing." }
    ];
    
    try {
      const response = await fetch('/api/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'default', messages })
      });
      const data = await response.json();
      const text = data.choices?.[0]?.message?.content;
      return { output: text || "No output generated." };
    } catch (error) {
      return { output: "Error: LLM call failed." };
    }
  }

  private async executeConditionalAgentNode(
    node: Node, 
    collectedInputs: string
  ): Promise<{ output: string; routingDecision: string; rawResponse: string }> {
    const options = typeof node.data.options === 'string'
      ? node.data.options.split(',').map((s: string) => s.trim()).filter(Boolean)
      : [];

    const messages = [
      { 
        role: 'system' as const, 
        content: `Instructions: ${node.data.instructions}\nYou MUST respond using this exact format:\nDECISION: [One of: ${options.join(', ')}]\nMESSAGE: [Content]\n`
      },
      { role: 'user' as const, content: collectedInputs || "Analyze and route this." }
    ];

    let responseText = "";
    try {
      const response = await fetch('/api/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'default', messages })
      });
      const data = await response.json();
      responseText = (data.choices?.[0]?.message?.content || "").trim();
    } catch (error) {
      responseText = "Error: LLM call failed.";
    }
    
    const decisionMatch = responseText.match(/DECISION:\s*([^\n|]+)/i);
    const messageMatch = responseText.match(/MESSAGE:\s*([\s\S]*)/i);
    
    const rawDecision = decisionMatch ? decisionMatch[1].trim() : "";
    const cleanRawDecision = normalizeText(rawDecision);
    
    let matchedOption = options.find((opt: string) => {
      const cleanOpt = normalizeText(opt);
      return cleanRawDecision === cleanOpt || 
             cleanOpt.includes(cleanRawDecision) || 
             cleanRawDecision.includes(cleanOpt);
    });

    if (!matchedOption) {
      matchedOption = options.find((opt: string) => {
        const cleanOpt = normalizeText(opt);
        return responseText.toLowerCase().includes(cleanOpt);
      });
    }

    matchedOption = matchedOption || options[0];
    
    const output = messageMatch ? messageMatch[1].trim() : responseText;
    
    return {
      output,
      routingDecision: matchedOption,
      rawResponse: responseText
    };
  }
}