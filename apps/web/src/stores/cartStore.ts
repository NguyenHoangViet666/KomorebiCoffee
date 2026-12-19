import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartSelectedOption {
  optionId: string;
  groupName: string;
  optionName: string;
  priceDelta: number;
}

export interface CartLineItem {
  lineKey: string;
  menuItemId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  selectedOptions: CartSelectedOption[];
  note: string;
}

export interface DineInTableContext {
  tableId: string;
  code: string;
  name: string;
  area: string | null;
  qrToken: string;
}

interface AddCartInput {
  menuItemId: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  basePrice: number;
  quantity: number;
  selectedOptions: CartSelectedOption[];
  note?: string;
}

interface CartState {
  items: CartLineItem[];
  dineInTable: DineInTableContext | null;
  addItem: (input: AddCartInput) => CartLineItem;
  updateQuantity: (lineKey: string, quantity: number) => void;
  removeItem: (lineKey: string) => CartLineItem | null;
  restoreItem: (item: CartLineItem) => void;
  clearCart: () => void;
  setDineInTable: (table: DineInTableContext | null) => void;
}

export function computeLineKey(
  menuItemId: string,
  selectedOptions: CartSelectedOption[],
  note: string,
): string {
  const sortedIds = selectedOptions
    .map((o) => o.optionId)
    .slice()
    .sort()
    .join(',');
  return `${menuItemId}::${sortedIds}::${note.trim()}`;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      dineInTable: null,

      addItem: (input) => {
        const cleanNote = (input.note ?? '').trim();
        const lineKey = computeLineKey(input.menuItemId, input.selectedOptions, cleanNote);
        const optionsTotal = input.selectedOptions.reduce((sum, o) => sum + o.priceDelta, 0);
        const unitPrice = input.basePrice + optionsTotal;
        const qty = Math.max(1, Math.min(50, input.quantity));

        const existing = get().items.find((i) => i.lineKey === lineKey);
        if (existing) {
          const updated: CartLineItem = {
            ...existing,
            quantity: Math.min(50, existing.quantity + qty),
          };
          set({
            items: get().items.map((i) => (i.lineKey === lineKey ? updated : i)),
          });
          return updated;
        }

        const newLine: CartLineItem = {
          lineKey,
          menuItemId: input.menuItemId,
          slug: input.slug,
          name: input.name,
          imageUrl: input.imageUrl,
          basePrice: input.basePrice,
          unitPrice,
          quantity: qty,
          selectedOptions: input.selectedOptions,
          note: cleanNote,
        };
        set({ items: [...get().items, newLine] });
        return newLine;
      },

      updateQuantity: (lineKey, quantity) => {
        if (quantity <= 0) {
          set({ items: get().items.filter((i) => i.lineKey !== lineKey) });
          return;
        }
        set({
          items: get().items.map((i) =>
            i.lineKey === lineKey ? { ...i, quantity: Math.min(50, quantity) } : i,
          ),
        });
      },

      removeItem: (lineKey) => {
        const target = get().items.find((i) => i.lineKey === lineKey) ?? null;
        if (!target) return null;
        set({ items: get().items.filter((i) => i.lineKey !== lineKey) });
        return target;
      },

      restoreItem: (item) => {
        const exists = get().items.some((i) => i.lineKey === item.lineKey);
        if (exists) {
          set({
            items: get().items.map((i) =>
              i.lineKey === item.lineKey
                ? { ...i, quantity: Math.min(50, i.quantity + item.quantity) }
                : i,
            ),
          });
        } else {
          set({ items: [...get().items, item] });
        }
      },

      clearCart: () => set({ items: [] }),

      setDineInTable: (table) => set({ dineInTable: table }),
    }),
    {
      name: 'komorebi_cart_v1',
      partialize: (state) => ({
        items: state.items,
        dineInTable: state.dineInTable,
      }),
    },
  ),
);

export function selectCartCount(state: CartState): number {
  return state.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function selectCartSubtotal(state: CartState): number {
  return state.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
}
