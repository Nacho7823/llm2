import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { CustomAgent } from '../../../shared/types/agent.js';
import * as nodeCrypto from 'crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..');
const AGENTS_PATH = join(PROJECT_ROOT, 'agents.json');

export class AgentService {
  private agents = new Map<string, CustomAgent>();

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (existsSync(AGENTS_PATH)) {
        const data = readFileSync(AGENTS_PATH, 'utf-8');
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          parsed.forEach(agent => this.agents.set(agent.id, agent));
        }
      }
    } catch (error) {
      console.error('[AgentService] Error loading agents:', error);
    }
  }

  public save() {
    try {
      const data = Array.from(this.agents.values());
      writeFileSync(AGENTS_PATH, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('[AgentService] Error saving agents:', error);
    }
  }

  public getAll(): CustomAgent[] {
    return Array.from(this.agents.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  public get(id: string): CustomAgent | undefined {
    return this.agents.get(id);
  }

  public create(data: { name: string; systemPrompt: string }): CustomAgent {
    const id = nodeCrypto.randomUUID();
    const agent: CustomAgent = {
      id,
      name: data.name,
      systemPrompt: data.systemPrompt,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    this.agents.set(id, agent);
    this.save();
    return agent;
  }

  public update(id: string, updates: Partial<CustomAgent>): CustomAgent | undefined {
    const agent = this.agents.get(id);
    if (agent) {
      Object.assign(agent, updates);
      agent.updatedAt = Date.now();
      this.save();
      return agent;
    }
    return undefined;
  }

  public delete(id: string): boolean {
    const result = this.agents.delete(id);
    if (result) this.save();
    return result;
  }
}

export const agentService = new AgentService();
