import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Message, Chat } from '../../../shared/types';

interface ChatState {
  chats: Chat[];
  activeChatId: string | null;
  isLoading: boolean;
  isStreaming: boolean;

  setChats: (chats: Chat[]) => void;
  addChat: (chat: Chat) => void;
  updateChat: (id: string, updates: Partial<Chat>) => void;
  deleteChat: (id: string) => void;
  setActiveChat: (id: string | null) => void;

  addMessage: (chatId: string, message: Message) => void;
  updateMessage: (chatId: string, messageId: string, updates: Partial<Message>) => void;

  setLoading: (loading: boolean) => void;
  setStreaming: (streaming: boolean) => void;

  getActiveChat: () => Chat | null;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
  chats: [],
  activeChatId: null,
  isLoading: false,
  isStreaming: false,

  setChats: (chats) => set({ chats }),

  addChat: (chat) => set((state) => ({ chats: [...state.chats, chat] })),

  updateChat: (id, updates) => set((state) => ({
    chats: state.chats.map((c) => c.id === id ? { ...c, ...updates } : c)
  })),

  deleteChat: (id) => set((state) => ({
    chats: state.chats.filter((c) => c.id !== id),
    activeChatId: state.activeChatId === id ? null : state.activeChatId
  })),

  setActiveChat: (id) => set({ activeChatId: id }),

  addMessage: (chatId, message) => set((state) => ({
    chats: state.chats.map((c) =>
      c.id === chatId
        ? { ...c, messages: [...c.messages, message], updatedAt: Date.now() }
        : c
    )
  })),

  updateMessage: (chatId, messageId, updates) => set((state) => ({
    chats: state.chats.map((c) =>
      c.id === chatId
        ? {
            ...c,
            messages: c.messages.map((m) =>
              m.id === messageId ? { ...m, ...updates } : m
            )
          }
        : c
    )
  })),

  setLoading: (isLoading) => set({ isLoading }),

  setStreaming: (isStreaming) => set({ isStreaming }),

  getActiveChat: () => {
    const { chats, activeChatId } = get();
    return chats.find((c) => c.id === activeChatId) || null;
  }
    }),
    {
      name: 'modlm-chat-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        chats: state.chats,
        activeChatId: state.activeChatId,
      }),
    }
  )
);