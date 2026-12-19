import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/lib/i18n';
import { useCartStore } from '@/stores/cartStore';
import { CheckoutPage } from '@/pages/CheckoutPage';

describe('CheckoutPage inline validation', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('vi');
    useCartStore.getState().setDineInTable(null);
    useCartStore.getState().clearCart();
    useCartStore.getState().addItem({
      menuItemId: 'm1',
      slug: 'ca-phe-sua-da',
      name: 'Cà phê sữa đá phin',
      imageUrl: null,
      basePrice: 35000,
      quantity: 1,
      selectedOptions: [],
    });

    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation((url: string) => {
        if (url.includes('/api/settings/public')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              shopName: 'Komorebi Coffee',
              address: '42 Lý Tự Trọng',
              phone: '028 3824 0918',
              openingHours: {
                mon: { open: '07:00', close: '22:00', closed: false },
                tue: { open: '07:00', close: '22:00', closed: false },
                wed: { open: '07:00', close: '22:00', closed: false },
                thu: { open: '07:00', close: '22:00', closed: false },
                fri: { open: '07:00', close: '22:00', closed: false },
                sat: { open: '07:00', close: '22:00', closed: false },
                sun: { open: '07:00', close: '22:00', closed: false },
              },
              deliveryFee: 15000,
              freeDeliveryThreshold: 200000,
              forceOpen: true,
              isOpen: true,
            }),
          });
        }
        return Promise.resolve({
          ok: true,
          json: async () => ({ user: null }),
        });
      }),
    );
  });

  it('validates Vietnamese phone number, name, and delivery address inline', async () => {
    const user = userEvent.setup();
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <CheckoutPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    // Switch to DELIVERY
    await user.click(screen.getByRole('button', { name: /Giao hàng tận nơi/i }));

    // Enter invalid phone number and submit
    const phoneInput = screen.getByLabelText(/Số điện thoại/i);
    await user.type(phoneInput, '12345');
    await user.click(screen.getByRole('button', { name: /Đặt món ngay/i }));

    await waitFor(() => {
      expect(screen.getByText(/Vui lòng nhập họ tên/i)).toBeInTheDocument();
      expect(screen.getByText(/Số điện thoại Việt Nam không hợp lệ/i)).toBeInTheDocument();
      expect(screen.getByText(/Vui lòng nhập địa chỉ giao hàng chi tiết/i)).toBeInTheDocument();
    });
  });
});
