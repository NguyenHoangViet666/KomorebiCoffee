import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';

describe('App M0 smoke test', () => {
  it('renders Komorebi editorial shell', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ status: 'ok', service: 'komorebi-api' }),
      }),
    );
    render(<App />);
    expect(screen.getByRole('heading', { name: /Komorebi/i })).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/API:\s*ok/i)).toBeInTheDocument();
    });
  });
});
