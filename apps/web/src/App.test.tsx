import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SUPPORTED_LOCALES } from '@komorebi/shared';
import i18n, { resources } from '@/lib/i18n';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import {
  selectCartCount,
  selectCartSubtotal,
  useCartStore,
} from '@/stores/cartStore';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      return collectKeys(v as Record<string, unknown>, key);
    }
    return [key];
  });
}

describe('i18n 7-language parity & LanguageSwitcher', () => {
  it('has identical translation keys across all 7 customer locales with no missing keys', () => {
    const customerNamespaces = ['common', 'menu', 'cart', 'checkout', 'reservation', 'account'] as const;

    for (const ns of customerNamespaces) {
      const viNs = resources.vi?.[ns] as Record<string, unknown> | undefined;
      expect(viNs).toBeDefined();
      const baseKeys = collectKeys(viNs ?? {}).sort();
      for (const locale of SUPPORTED_LOCALES) {
        const locNs = resources[locale]?.[ns] as Record<string, unknown> | undefined;
        const locKeys = collectKeys(locNs ?? {}).sort();
        expect(locKeys, `Locale ${locale} namespace ${ns}`).toEqual(baseKeys);
      }
    }
  });

  it('switches language via LanguageSwitcher and updates <html lang>', async () => {
    await i18n.changeLanguage('vi');
    const user = userEvent.setup();
    const { unmount } = render(<LanguageSwitcher />);

    const jaBtn = screen.getByRole('button', { name: '日本語' });
    await user.click(jaBtn);

    await waitFor(() => {
      expect(i18n.language).toBe('ja');
      expect(document.documentElement.lang).toBe('ja');
    });

    const deBtn = screen.getByRole('button', { name: 'Deutsch' });
    await user.click(deBtn);

    await waitFor(() => {
      expect(i18n.language).toBe('de');
      expect(document.documentElement.lang).toBe('de');
    });

    unmount();
    await i18n.changeLanguage('vi');
  });
});

describe('CartStore merging & totals', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it('merges identical items with same options and note, and keeps different notes separate', () => {
    const store = useCartStore.getState();

    store.addItem({
      menuItemId: 'm1',
      slug: 'uji-matcha-latte',
      name: 'Matcha Latte Uji',
      imageUrl: null,
      basePrice: 62000,
      quantity: 1,
      selectedOptions: [
        { optionId: 'size-m', groupName: 'Size', optionName: 'M', priceDelta: 5000 },
        { optionId: 'milk-oat', groupName: 'Milk', optionName: 'Oat', priceDelta: 10000 },
      ],
      note: 'Ít đá',
    });

    // Same item, same options (different order), same note -> should merge to qty 3
    store.addItem({
      menuItemId: 'm1',
      slug: 'uji-matcha-latte',
      name: 'Matcha Latte Uji',
      imageUrl: null,
      basePrice: 62000,
      quantity: 2,
      selectedOptions: [
        { optionId: 'milk-oat', groupName: 'Milk', optionName: 'Oat', priceDelta: 10000 },
        { optionId: 'size-m', groupName: 'Size', optionName: 'M', priceDelta: 5000 },
      ],
      note: '  Ít đá  ',
    });

    // Different note -> separate cart line
    store.addItem({
      menuItemId: 'm1',
      slug: 'uji-matcha-latte',
      name: 'Matcha Latte Uji',
      imageUrl: null,
      basePrice: 62000,
      quantity: 1,
      selectedOptions: [
        { optionId: 'size-m', groupName: 'Size', optionName: 'M', priceDelta: 5000 },
        { optionId: 'milk-oat', groupName: 'Milk', optionName: 'Oat', priceDelta: 10000 },
      ],
      note: 'Không đá',
    });

    const state = useCartStore.getState();
    expect(state.items).toHaveLength(2);
    expect(selectCartCount(state)).toBe(4);
    expect(selectCartSubtotal(state)).toBe(4 * (62000 + 5000 + 10000));
  });

  it('supports optimistic remove and restore (undo)', () => {
    const store = useCartStore.getState();
    const added = store.addItem({
      menuItemId: 'm2',
      slug: 'ca-phe-sua-da',
      name: 'Cà phê sữa đá phin',
      imageUrl: null,
      basePrice: 35000,
      quantity: 2,
      selectedOptions: [],
    });

    const removed = useCartStore.getState().removeItem(added.lineKey);
    expect(useCartStore.getState().items).toHaveLength(0);
    expect(removed).not.toBeNull();

    useCartStore.getState().restoreItem(removed!);
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(selectCartSubtotal(useCartStore.getState())).toBe(70000);
  });
});

describe('ErrorBoundary fallback', () => {
  it('renders the recovery UI instead of crashing when a child throws', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Boom(): never {
      throw new Error('Simulated render crash');
    }
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByText('Có chút gián đoạn nhẹ')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tải lại trang' })).toBeInTheDocument();
    spy.mockRestore();
  });
});
