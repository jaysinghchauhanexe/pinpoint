import { create } from 'zustand';
import type { ElementContext, PinpointChange, SelectedElementEntry } from './types';

export interface DraftSelection {
  /** Non-empty when editing an existing saved change */
  editingChangeId?: string;
  elements: SelectedElementEntry[];
  comment: string;
}

interface PinpointState {
  isActive: boolean;
  hoveredElement: HTMLElement | null;
  draft: DraftSelection | null;
  changes: PinpointChange[];
  promptModalOpen: boolean;
  generatedPrompt: string;
  showCancelConfirm: boolean;

  setActive: (active: boolean) => void;
  toggleActive: () => void;
  setHoveredElement: (el: HTMLElement | null) => void;

  /** Start or append to a draft selection */
  selectElement: (
    el: HTMLElement,
    context: ElementContext,
    multiSelect: boolean
  ) => void;
  setDraftComment: (comment: string) => void;
  saveDraft: () => void;
  removeDraftOrChange: () => void;
  closeDraft: () => void;

  /** Open an existing saved change for editing */
  editChange: (changeId: string) => void;

  /** Replace all changes (e.g. when restoring from session storage) */
  setChanges: (changes: PinpointChange[]) => void;

  setPromptModal: (open: boolean, prompt?: string) => void;
  setShowCancelConfirm: (show: boolean) => void;
  resetAll: () => void;
}

function renumberChanges(changes: PinpointChange[]): PinpointChange[] {
  return changes.map((c, idx) => ({ ...c, number: idx + 1 }));
}

export const usePinpointStore = create<PinpointState>((set, get) => ({
  isActive: false,
  hoveredElement: null,
  draft: null,
  changes: [],
  promptModalOpen: false,
  generatedPrompt: '',
  showCancelConfirm: false,

  setActive: (active) =>
    set({
      isActive: active,
      hoveredElement: active ? get().hoveredElement : null,
      draft: active ? get().draft : null,
      showCancelConfirm: false,
    }),

  toggleActive: () => {
    const next = !get().isActive;
    get().setActive(next);
  },

  setHoveredElement: (el) => set({ hoveredElement: el }),

  selectElement: (el, context, multiSelect) => {
    const { draft } = get();
    const entry: SelectedElementEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      element: el,
      context,
    };

    if (multiSelect && draft) {
      // Avoid adding the exact same DOM element twice to the same draft
      const alreadyInDraft = draft.elements.some((item) => item.element === el);
      if (alreadyInDraft) return;
      set({
        draft: {
          ...draft,
          elements: [...draft.elements, entry],
        },
      });
      return;
    }

    set({
      draft: {
        elements: [entry],
        comment: '',
      },
    });
  },

  setDraftComment: (comment) => {
    const { draft } = get();
    if (!draft) return;
    set({ draft: { ...draft, comment } });
  },

  saveDraft: () => {
    const { draft, changes } = get();
    if (!draft || draft.elements.length === 0) return;
    const trimmed = draft.comment.trim();
    if (!trimmed) return;

    if (draft.editingChangeId) {
      const updated = changes.map((c) =>
        c.id === draft.editingChangeId
          ? { ...c, comment: trimmed, elements: draft.elements }
          : c
      );
      set({ changes: renumberChanges(updated), draft: null });
    } else {
      const nextChange: PinpointChange = {
        id: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        number: changes.length + 1,
        comment: trimmed,
        elements: draft.elements,
        createdAt: Date.now(),
      };
      set({ changes: [...changes, nextChange], draft: null });
    }
  },

  removeDraftOrChange: () => {
    const { draft, changes } = get();
    if (!draft) return;
    if (draft.editingChangeId) {
      const filtered = changes.filter((c) => c.id !== draft.editingChangeId);
      set({ changes: renumberChanges(filtered), draft: null });
    } else {
      set({ draft: null });
    }
  },

  closeDraft: () => set({ draft: null }),

  editChange: (changeId) => {
    const found = get().changes.find((c) => c.id === changeId);
    if (!found) return;
    set({
      draft: {
        editingChangeId: found.id,
        elements: found.elements,
        comment: found.comment,
      },
    });
  },

  setChanges: (changes) => set({ changes: renumberChanges(changes) }),

  setPromptModal: (open, prompt) =>
    set({
      promptModalOpen: open,
      generatedPrompt: prompt ?? get().generatedPrompt,
    }),

  setShowCancelConfirm: (show) => set({ showCancelConfirm: show }),

  resetAll: () =>
    set({
      isActive: false,
      hoveredElement: null,
      draft: null,
      changes: [],
      promptModalOpen: false,
      generatedPrompt: '',
      showCancelConfirm: false,
    }),
}));
