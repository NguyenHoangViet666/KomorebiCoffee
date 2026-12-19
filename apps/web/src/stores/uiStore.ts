import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface ToastMessage {
  id: string;
  message: string;
  variant?: 'default' | 'error' | 'success';
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

export interface FlyParticle {
  id: string;
  imageUrl: string | null;
  fromX: number;
  fromY: number;
}

interface UIState {
  soundEnabled: boolean; // Customer sound: OFF by default per spec 7.5
  adminSoundEnabled: boolean; // Admin alert chime: ON by default per spec 7.5
  menuViewMode: 'grid' | 'list';
  cartDrawerOpen: boolean;
  fullscreenMenuOpen: boolean;
  toasts: ToastMessage[];
  flyParticles: FlyParticle[];
  cartBumpTick: number;

  toggleSound: () => void;
  toggleAdminSound: () => void;
  setMenuViewMode: (mode: 'grid' | 'list') => void;
  setCartDrawerOpen: (open: boolean) => void;
  setFullscreenMenuOpen: (open: boolean) => void;
  pushToast: (toast: Omit<ToastMessage, 'id'>) => string;
  dismissToast: (id: string) => void;
  launchFlyToCart: (fromX: number, fromY: number, imageUrl: string | null) => void;
  removeFlyParticle: (id: string) => void;
  bumpCartIcon: () => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      soundEnabled: false,
      adminSoundEnabled: true,
      menuViewMode: 'grid',
      cartDrawerOpen: false,
      fullscreenMenuOpen: false,
      toasts: [],
      flyParticles: [],
      cartBumpTick: 0,

      toggleSound: () => set({ soundEnabled: !get().soundEnabled }),
      toggleAdminSound: () => set({ adminSoundEnabled: !get().adminSoundEnabled }),
      setMenuViewMode: (mode) => set({ menuViewMode: mode }),
      setCartDrawerOpen: (open) => set({ cartDrawerOpen: open }),
      setFullscreenMenuOpen: (open) => set({ fullscreenMenuOpen: open }),

      pushToast: (toast) => {
        const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const durationMs = toast.durationMs ?? (toast.onAction ? 5000 : 3200);
        set({ toasts: [...get().toasts.slice(-2), { ...toast, id, durationMs }] });
        setTimeout(() => {
          get().dismissToast(id);
        }, durationMs);
        return id;
      },

      dismissToast: (id) => {
        set({ toasts: get().toasts.filter((t) => t.id !== id) });
      },

      launchFlyToCart: (fromX, fromY, imageUrl) => {
        const id = `fly-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        set({ flyParticles: [...get().flyParticles, { id, fromX, fromY, imageUrl }] });
      },

      removeFlyParticle: (id) => {
        set({ flyParticles: get().flyParticles.filter((p) => p.id !== id) });
      },

      bumpCartIcon: () => set({ cartBumpTick: get().cartBumpTick + 1 }),
    }),
    {
      name: 'komorebi_ui_v1',
      partialize: (state) => ({
        soundEnabled: state.soundEnabled,
        adminSoundEnabled: state.adminSoundEnabled,
        menuViewMode: state.menuViewMode,
      }),
    },
  ),
);
