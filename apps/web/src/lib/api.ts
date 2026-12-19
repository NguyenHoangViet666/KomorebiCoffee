import type { ShopSettings, SupportedLocale, UserRole } from '@komorebi/shared';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  const headers: Record<string, string> = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (init?.headers) {
    Object.assign(headers, init.headers);
  }

  const res = await fetch(path, {
    ...init,
    credentials: 'include',
    headers,
  });

  if (!res.ok) {
    let code = 'HTTP_ERROR';
    let message = res.statusText || 'Request failed';
    let details: unknown;
    try {
      const body = (await res.json()) as {
        error?: { code?: string; message?: string; details?: unknown };
      };
      if (body?.error) {
        code = body.error.code ?? code;
        message = body.error.message ?? message;
        details = body.error.details;
      }
    } catch {
      // Non-JSON error
    }
    throw new ApiError(res.status, code, message, details);
  }

  return (await res.json()) as T;
}

export interface PublicSettingsResponse extends ShopSettings {
  isOpen: boolean;
}

export interface MenuOptionDto {
  id: string;
  key: string;
  name: string;
  priceDelta: number;
  isDefault: boolean;
  sortOrder: number;
}

export interface MenuOptionGroupDto {
  id: string;
  key: string;
  name: string;
  selectionType: 'SINGLE' | 'MULTI';
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  options: MenuOptionDto[];
}

export interface MenuItemDto {
  id: string;
  categoryId: string;
  categorySlug: string;
  categoryName?: string;
  slug: string;
  name: string;
  description: string;
  basePrice: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  tags: string[];
  ratingAvg?: number;
  ratingCount?: number;
  optionGroups: MenuOptionGroupDto[];
}

export interface MenuCategoryDto {
  id: string;
  slug: string;
  sortOrder: number;
  name: string;
  items: MenuItemDto[];
}

export interface MenuResponse {
  locale: SupportedLocale;
  categories: MenuCategoryDto[];
}

export interface AuthUserDto {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: UserRole;
  locale: SupportedLocale;
  isActive: boolean;
  savedAddress: string | null;
  createdAt: string;
}

export function fetchPublicSettings(): Promise<PublicSettingsResponse> {
  return apiFetch<PublicSettingsResponse>('/api/settings/public');
}

export function fetchMenu(lang: SupportedLocale): Promise<MenuResponse> {
  return apiFetch<MenuResponse>(`/api/menu?lang=${encodeURIComponent(lang)}`);
}

export function fetchCurrentUser(): Promise<{ user: AuthUserDto | null }> {
  return apiFetch<{ user: AuthUserDto | null }>('/api/auth/me');
}
