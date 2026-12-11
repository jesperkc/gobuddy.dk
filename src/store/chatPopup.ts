import { create } from "zustand";

interface ChatPopupState {
  isOpen: boolean;
  buddyId: string | null;
  buddyName: string | null;
  /** Suggested text for the message field; the user edits and sends it. */
  draft: string | null;
  openChat: (buddyId: string, buddyName: string | null, draft?: string) => void;
  closeChat: () => void;
}

export const useChatPopupStore = create<ChatPopupState>((set) => ({
  isOpen: false,
  buddyId: null,
  buddyName: null,
  draft: null,
  openChat: (buddyId, buddyName, draft) => set({ isOpen: true, buddyId, buddyName, draft: draft ?? null }),
  closeChat: () => set({ isOpen: false, buddyId: null, buddyName: null, draft: null }),
}));
