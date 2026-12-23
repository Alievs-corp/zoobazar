import { create } from 'zustand';

interface MenuSheetState {
  readonly open: boolean;
  show: () => void;
  hide: () => void;
}

export const useMenuSheet = create<MenuSheetState>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));
