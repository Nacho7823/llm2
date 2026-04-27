import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { Chat, Message } from '../../../shared/types/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..');
const CHATS_PATH = join(PROJECT_ROOT, 'chats.json');

export class ChatService {
  private chats = new Map<string, Chat>();

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (existsSync(CHATS_PATH)) {
        const data = readFileSync(CHATS_PATH, 'utf-8');
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          parsed.forEach(chat => this.chats.set(chat.id, chat));
        }
      }
    } catch (error) {
      console.error('[ChatService] Error loading chats:', error);
    }
  }

  public save() {
    try {
      const data = Array.from(this.chats.values());
      writeFileSync(CHATS_PATH, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('[ChatService] Error saving chats:', error);
    }
  }

  public getAll(): Chat[] {
    return Array.from(this.chats.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  public get(id: string): Chat | undefined {
    return this.chats.get(id);
  }

  public create(title?: string): Chat {
    const id = crypto.randomUUID();
    const chat: Chat = {
      id,
      title: title || 'New Chat',
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    this.chats.set(id, chat);
    this.save();
    return chat;
  }

  public update(id: string, updates: Partial<Chat>): Chat | undefined {
    const chat = this.chats.get(id);
    if (chat) {
      Object.assign(chat, updates);
      chat.updatedAt = Date.now();
      this.save();
      return chat;
    }
    return undefined;
  }

  public delete(id: string): boolean {
    const result = this.chats.delete(id);
    if (result) this.save();
    return result;
  }

  public addMessage(chatId: string, message: Message) {
    const chat = this.chats.get(chatId);
    if (chat) {
      const exists = chat.messages.some(m => m.id === message.id);
      if (!exists) {
        chat.messages.push(message);
        chat.updatedAt = Date.now();
        this.save();
      }
    }
  }

}

export const chatService = new ChatService();
