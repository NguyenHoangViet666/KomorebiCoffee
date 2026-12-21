import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  formatVnd,
  LOCALE_LABELS,
  MENU_TAGS,
  SUPPORTED_LOCALES,
  type MenuTag,
  type SupportedLocale,
} from '@komorebi/shared';
import { ApiError, apiFetch } from '@/lib/api';
import { useUIStore } from '@/stores/uiStore';
import {
  Badge,
  Button,
  ConfirmDialog,
  EditorialIndex,
  Skeleton,
} from '@/components/ui/EditorialPrimitives';

interface AdminCategoryDto {
  id: string;
  slug: string;
  sortOrder: number;
  isActive: boolean;
  translations: Array<{ locale: SupportedLocale; name: string }>;
  _count: { items: number };
}

interface AdminOptionGroupDto {
  id: string;
  key: string;
  selectionType: 'SINGLE' | 'MULTI';
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  translations: Array<{ locale: SupportedLocale; name: string }>;
  options: Array<{
    id: string;
    key: string;
    priceDelta: number;
    isDefault: boolean;
    sortOrder: number;
    translations: Array<{ locale: SupportedLocale; name: string }>;
  }>;
  _count: { menuItems: number };
}

interface AdminMenuItemDto {
  id: string;
  categoryId: string;
  slug: string;
  basePrice: number;
  imageUrl: string | null;
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
  tags: string[];
  translations: Array<{ locale: SupportedLocale; name: string; description: string }>;
  optionGroups: Array<{ optionGroupId: string }>;
  category: { translations: Array<{ locale: string; name: string }> };
}

function getTrName(list: Array<{ locale: string; name: string }>, loc = 'vi'): string {
  return (
    list.find((t) => t.locale === loc)?.name ??
    list.find((t) => t.locale === 'vi')?.name ??
    list[0]?.name ??
    '—'
  );
}

export function AdminMenuPage() {
  const { t } = useTranslation(['admin', 'common', 'menu']);
  const queryClient = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);

  const [tab, setTab] = useState<'items' | 'categories' | 'options'>('items');
  const [catFilter, setCatFilter] = useState('');
  const [search, setSearch] = useState('');

  // Item modal state
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdminMenuItemDto | null>(null);
  const [activeLangTab, setActiveLangTab] = useState<SupportedLocale>('vi');
  const [itemForm, setItemForm] = useState({
    categoryId: '',
    slug: '',
    basePrice: 45000,
    imageUrl: '',
    isAvailable: true,
    isFeatured: false,
    tags: [] as MenuTag[],
    optionGroupIds: [] as string[],
    translations: {} as Record<SupportedLocale, { name: string; description: string }>,
  });
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<AdminCategoryDto | null>(null);
  const [catLangTab, setCatLangTab] = useState<SupportedLocale>('vi');
  const [catForm, setCatForm] = useState({
    slug: '',
    isActive: true,
    names: {} as Record<SupportedLocale, string>,
  });

  // Option group modal state
  const [optModalOpen, setOptModalOpen] = useState(false);
  const [editingOptGroup, setEditingOptGroup] = useState<AdminOptionGroupDto | null>(null);
  const [optForm, setOptForm] = useState({
    key: '',
    selectionType: 'SINGLE' as 'SINGLE' | 'MULTI',
    isRequired: false,
    minSelect: 0,
    maxSelect: 1,
    viName: '',
    enName: '',
    options: [{ key: 'default', viName: 'Mặc định', enName: 'Default', priceDelta: 0, isDefault: true }],
  });

  // Delete confirm
  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: 'item' | 'category' | 'optionGroup';
    id: string;
    label: string;
  } | null>(null);

  const { data: itemsData, isLoading: itemsLoading } = useQuery({
    queryKey: ['admin-menu-items'],
    queryFn: () => apiFetch<{ items: AdminMenuItemDto[] }>('/api/admin/menu-items'),
  });

  const { data: catsData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: () => apiFetch<{ categories: AdminCategoryDto[] }>('/api/admin/categories'),
  });

  const { data: optGroupsData } = useQuery({
    queryKey: ['admin-option-groups'],
    queryFn: () => apiFetch<{ optionGroups: AdminOptionGroupDto[] }>('/api/admin/option-groups'),
  });

  const items = itemsData?.items ?? [];
  const categories = catsData?.categories ?? [];
  const optionGroups = optGroupsData?.optionGroups ?? [];

  const filteredItems = items.filter((item) => {
    if (catFilter && item.categoryId !== catFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return item.translations.some((tr) => tr.name.toLowerCase().includes(q)) || item.slug.includes(q);
    }
    return true;
  });

  // Optimistic toggle Sold Out directly on list (per spec 5.6 & 7.5)
  const toggleAvailability = async (item: AdminMenuItemDto) => {
    const nextVal = !item.isAvailable;
    const prev = queryClient.getQueryData<{ items: AdminMenuItemDto[] }>(['admin-menu-items']);
    queryClient.setQueryData<{ items: AdminMenuItemDto[] }>(['admin-menu-items'], (old) =>
      old
        ? {
            items: old.items.map((it) =>
              it.id === item.id ? { ...it, isAvailable: nextVal } : it,
            ),
          }
        : old,
    );
    try {
      await apiFetch(`/api/admin/menu-items/${item.id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ isAvailable: nextVal }),
      });
      void queryClient.invalidateQueries({ queryKey: ['menu'] });
    } catch (err) {
      if (prev) queryClient.setQueryData(['admin-menu-items'], prev);
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    }
  };

  const openCreateItem = () => {
    const emptyTr = Object.fromEntries(
      SUPPORTED_LOCALES.map((loc) => [loc, { name: '', description: '' }]),
    ) as Record<SupportedLocale, { name: string; description: string }>;
    setEditingItem(null);
    setActiveLangTab('vi');
    setItemForm({
      categoryId: categories[0]?.id ?? '',
      slug: '',
      basePrice: 45000,
      imageUrl: '',
      isAvailable: true,
      isFeatured: false,
      tags: [],
      optionGroupIds: [],
      translations: emptyTr,
    });
    setItemModalOpen(true);
  };

  const openEditItem = (item: AdminMenuItemDto) => {
    const trMap = Object.fromEntries(
      SUPPORTED_LOCALES.map((loc) => {
        const found = item.translations.find((tr) => tr.locale === loc);
        return [loc, { name: found?.name ?? '', description: found?.description ?? '' }];
      }),
    ) as Record<SupportedLocale, { name: string; description: string }>;

    setEditingItem(item);
    setActiveLangTab('vi');
    setItemForm({
      categoryId: item.categoryId,
      slug: item.slug,
      basePrice: item.basePrice,
      imageUrl: item.imageUrl ?? '',
      isAvailable: item.isAvailable,
      isFeatured: item.isFeatured,
      tags: item.tags as MenuTag[],
      optionGroupIds: item.optionGroups.map((o) => o.optionGroupId),
      translations: trMap,
    });
    setItemModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append('image', file);
      const res = await apiFetch<{ url: string }>('/api/admin/uploads/image', {
        method: 'POST',
        body: form,
      });
      setItemForm((f) => ({ ...f, imageUrl: res.url }));
      pushToast({ message: 'Image uploaded', variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : 'Upload failed',
        variant: 'error',
      });
    } finally {
      setUploading(false);
    }
  };

  const saveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const translations = SUPPORTED_LOCALES.filter(
        (loc) => itemForm.translations[loc]?.name.trim().length > 0,
      ).map((loc) => ({
        locale: loc,
        name: itemForm.translations[loc].name.trim(),
        description: itemForm.translations[loc].description.trim(),
      }));

      const payload = {
        categoryId: itemForm.categoryId,
        slug: itemForm.slug.trim(),
        basePrice: Number(itemForm.basePrice),
        imageUrl: itemForm.imageUrl.trim() || null,
        isAvailable: itemForm.isAvailable,
        isFeatured: itemForm.isFeatured,
        tags: itemForm.tags,
        optionGroupIds: itemForm.optionGroupIds,
        translations,
      };

      if (editingItem) {
        await apiFetch(`/api/admin/menu-items/${editingItem.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/admin/menu-items', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setItemModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-menu-items'] });
      void queryClient.invalidateQueries({ queryKey: ['menu'] });
      pushToast({ message: t('common:actions.save'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const reorderList = async (kind: 'items' | 'categories', index: number, delta: -1 | 1) => {
    const source = kind === 'items' ? filteredItems : categories;
    const swapIdx = index + delta;
    if (swapIdx < 0 || swapIdx >= source.length) return;
    const ids = source.map((x) => x.id);
    const tmp = ids[index]!;
    ids[index] = ids[swapIdx]!;
    ids[swapIdx] = tmp;

    try {
      await apiFetch(
        kind === 'items' ? '/api/admin/menu-items/reorder' : '/api/admin/categories/reorder',
        { method: 'POST', body: JSON.stringify({ ids }) },
      );
      void queryClient.invalidateQueries({
        queryKey: [kind === 'items' ? 'admin-menu-items' : 'admin-categories'],
      });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : 'Reorder failed',
        variant: 'error',
      });
    }
  };

  const openCategoryModal = (cat?: AdminCategoryDto) => {
    const names = Object.fromEntries(
      SUPPORTED_LOCALES.map((loc) => [
        loc,
        cat?.translations.find((tr) => tr.locale === loc)?.name ?? '',
      ]),
    ) as Record<SupportedLocale, string>;
    setEditingCat(cat ?? null);
    setCatLangTab('vi');
    setCatForm({ slug: cat?.slug ?? '', isActive: cat?.isActive ?? true, names });
    setCatModalOpen(true);
  };

  const saveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const translations = SUPPORTED_LOCALES.filter((loc) => catForm.names[loc]?.trim()).map(
        (loc) => ({ locale: loc, name: catForm.names[loc].trim() }),
      );
      const body = { slug: catForm.slug.trim(), isActive: catForm.isActive, translations };
      if (editingCat) {
        await apiFetch(`/api/admin/categories/${editingCat.id}`, {
          method: 'PATCH',
          body: JSON.stringify(body),
        });
      } else {
        await apiFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify(body) });
      }
      setCatModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      void queryClient.invalidateQueries({ queryKey: ['menu'] });
      pushToast({ message: t('common:actions.save'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const openOptionGroupModal = (grp?: AdminOptionGroupDto) => {
    setEditingOptGroup(grp ?? null);
    if (grp) {
      setOptForm({
        key: grp.key,
        selectionType: grp.selectionType,
        isRequired: grp.isRequired,
        minSelect: grp.minSelect,
        maxSelect: grp.maxSelect,
        viName: grp.translations.find((tr) => tr.locale === 'vi')?.name ?? '',
        enName: grp.translations.find((tr) => tr.locale === 'en')?.name ?? '',
        options: grp.options.map((o) => ({
          key: o.key,
          viName: o.translations.find((tr) => tr.locale === 'vi')?.name ?? o.key,
          enName: o.translations.find((tr) => tr.locale === 'en')?.name ?? '',
          priceDelta: o.priceDelta,
          isDefault: o.isDefault,
        })),
      });
    } else {
      setOptForm({
        key: '',
        selectionType: 'SINGLE',
        isRequired: false,
        minSelect: 0,
        maxSelect: 1,
        viName: '',
        enName: '',
        options: [{ key: 'opt-1', viName: '', enName: '', priceDelta: 0, isDefault: true }],
      });
    }
    setOptModalOpen(true);
  };

  const saveOptionGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        key: optForm.key.trim(),
        selectionType: optForm.selectionType,
        isRequired: optForm.isRequired,
        minSelect: Number(optForm.minSelect),
        maxSelect: Number(optForm.maxSelect),
        translations: [
          { locale: 'vi', name: optForm.viName.trim() },
          ...(optForm.enName.trim() ? [{ locale: 'en', name: optForm.enName.trim() }] : []),
        ],
        options: optForm.options.map((o, idx) => ({
          key: o.key.trim() || `opt-${idx + 1}`,
          priceDelta: Number(o.priceDelta),
          isDefault: o.isDefault,
          sortOrder: idx + 1,
          translations: [
            { locale: 'vi', name: o.viName.trim() },
            ...(o.enName.trim() ? [{ locale: 'en', name: o.enName.trim() }] : []),
          ],
        })),
      };

      if (editingOptGroup) {
        await apiFetch(`/api/admin/option-groups/${editingOptGroup.id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch('/api/admin/option-groups', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setOptModalOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-option-groups'] });
      void queryClient.invalidateQueries({ queryKey: ['menu'] });
      pushToast({ message: t('common:actions.save'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    try {
      const endpoint =
        deleteConfirm.kind === 'item'
          ? `/api/admin/menu-items/${deleteConfirm.id}`
          : deleteConfirm.kind === 'category'
            ? `/api/admin/categories/${deleteConfirm.id}`
            : `/api/admin/option-groups/${deleteConfirm.id}`;
      await apiFetch(endpoint, { method: 'DELETE' });
      void queryClient.invalidateQueries({ queryKey: ['admin-menu-items'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-categories'] });
      void queryClient.invalidateQueries({ queryKey: ['admin-option-groups'] });
      void queryClient.invalidateQueries({ queryKey: ['menu'] });
      setDeleteConfirm(null);
      pushToast({ message: t('common:actions.delete'), variant: 'success' });
    } catch (err) {
      pushToast({
        message: err instanceof ApiError ? err.message : t('common:errors.genericDesc'),
        variant: 'error',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <EditorialIndex label={t('admin:menu.eyebrow')} />
          <h1 className="mt-3 font-display text-h1 text-ink">{t('admin:menu.title')}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab === 'items' && (
            <Button variant="primary" size="sm" onClick={openCreateItem}>
              <Plus size={14} strokeWidth={1.5} />
              <span>{t('admin:menu.addItem')}</span>
            </Button>
          )}
          {tab === 'categories' && (
            <Button variant="primary" size="sm" onClick={() => openCategoryModal()}>
              <Plus size={14} strokeWidth={1.5} />
              <span>{t('admin:menu.addCategory')}</span>
            </Button>
          )}
          {tab === 'options' && (
            <Button variant="primary" size="sm" onClick={() => openOptionGroupModal()}>
              <Plus size={14} strokeWidth={1.5} />
              <span>{t('admin:menu.addOptionGroup')}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Section tabs */}
      <div className="flex gap-2 border-b border-line">
        {(
          [
            { id: 'items', label: t('admin:menu.tabItems'), count: items.length },
            { id: 'categories', label: t('admin:menu.tabCategories'), count: categories.length },
            { id: 'options', label: t('admin:menu.tabOptions'), count: optionGroups.length },
          ] as const
        ).map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            className={`px-4 py-3 font-mono text-xs uppercase tracking-[0.16em] border-b-2 transition-colors ${
              tab === tb.id
                ? 'border-accent text-accent'
                : 'border-transparent text-ink-muted hover:text-ink'
            }`}
          >
            {tb.label} <span className="opacity-60">({tb.count})</span>
          </button>
        ))}
      </div>

      {/* TAB 1: MENU ITEMS */}
      {tab === 'items' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('menu:searchPlaceholder')}
              className="px-3.5 py-2 bg-surface border border-line text-sm min-w-[220px]"
            />
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              aria-label="Filter category"
              className="px-3.5 py-2 bg-surface border border-line text-sm"
            >
              <option value="">{t('menu:allCategories')}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {getTrName(c.translations)}
                </option>
              ))}
            </select>
          </div>

          {itemsLoading ? (
            <Skeleton className="h-64" />
          ) : (
            <div className="border border-line bg-surface overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4">Stock</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredItems.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-paper/60">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-12 bg-paper border border-line shrink-0 overflow-hidden">
                            {item.imageUrl && (
                              <img
                                src={item.imageUrl}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-ink">
                              {getTrName(item.translations)}
                            </p>
                            <p className="font-mono text-[11px] text-ink-muted">
                              {item.slug} · {item.translations.length}/7 langs
                              {item.isFeatured ? ` · ★ ${t('admin:menu.featured')}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-ink-muted text-xs">
                        {getTrName(item.category.translations)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">
                        {formatVnd(item.basePrice, 'vi')}
                      </td>
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => void toggleAvailability(item)}
                          className={`px-3 py-1 border font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                            item.isAvailable
                              ? 'border-accent bg-accent-soft text-accent'
                              : 'border-danger/50 bg-danger/5 text-danger'
                          }`}
                        >
                          {item.isAvailable ? t('admin:menu.inStock') : t('admin:menu.outOfStock')}
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Move up"
                            onClick={() => void reorderList('items', idx, -1)}
                            className="p-2 text-ink-muted hover:text-ink"
                          >
                            <ArrowUp size={14} strokeWidth={1.25} />
                          </button>
                          <button
                            type="button"
                            aria-label="Move down"
                            onClick={() => void reorderList('items', idx, 1)}
                            className="p-2 text-ink-muted hover:text-ink"
                          >
                            <ArrowDown size={14} strokeWidth={1.25} />
                          </button>
                          <button
                            type="button"
                            aria-label="Edit item"
                            onClick={() => openEditItem(item)}
                            className="p-2 text-ink-muted hover:text-accent"
                          >
                            <Edit3 size={14} strokeWidth={1.25} />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete item"
                            onClick={() =>
                              setDeleteConfirm({
                                kind: 'item',
                                id: item.id,
                                label: getTrName(item.translations),
                              })
                            }
                            className="p-2 text-ink-muted hover:text-danger"
                          >
                            <Trash2 size={14} strokeWidth={1.25} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CATEGORIES */}
      {tab === 'categories' && (
        <div className="border border-line bg-surface overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-line bg-paper font-mono text-[11px] uppercase tracking-[0.16em] text-ink-muted">
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Name (VI)</th>
                <th className="py-3 px-4">Slug</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {categories.map((cat, idx) => (
                <tr key={cat.id}>
                  <td className="py-3 px-4 font-mono text-xs">{cat.sortOrder}</td>
                  <td className="py-3 px-4 font-medium text-ink">
                    {getTrName(cat.translations)}
                  </td>
                  <td className="py-3 px-4 font-mono text-xs text-ink-muted">{cat.slug}</td>
                  <td className="py-3 px-4 font-mono text-xs">{cat._count.items}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void reorderList('categories', idx, -1)}
                        className="p-2 text-ink-muted hover:text-ink"
                      >
                        <ArrowUp size={14} strokeWidth={1.25} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void reorderList('categories', idx, 1)}
                        className="p-2 text-ink-muted hover:text-ink"
                      >
                        <ArrowDown size={14} strokeWidth={1.25} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openCategoryModal(cat)}
                        className="p-2 text-ink-muted hover:text-accent"
                      >
                        <Edit3 size={14} strokeWidth={1.25} />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteConfirm({
                            kind: 'category',
                            id: cat.id,
                            label: getTrName(cat.translations),
                          })
                        }
                        className="p-2 text-ink-muted hover:text-danger"
                      >
                        <Trash2 size={14} strokeWidth={1.25} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: OPTION GROUPS */}
      {tab === 'options' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {optionGroups.map((grp) => (
            <div key={grp.id} className="border border-line bg-surface p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-xl text-ink">{getTrName(grp.translations)}</h3>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {grp.key} · {grp.selectionType} · {grp.isRequired ? 'Required' : 'Optional'} ·{' '}
                    {grp._count.menuItems} items
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => openOptionGroupModal(grp)}
                    className="p-2 text-ink-muted hover:text-accent"
                  >
                    <Edit3 size={14} strokeWidth={1.25} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDeleteConfirm({
                        kind: 'optionGroup',
                        id: grp.id,
                        label: getTrName(grp.translations),
                      })
                    }
                    className="p-2 text-ink-muted hover:text-danger"
                  >
                    <Trash2 size={14} strokeWidth={1.25} />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 border-t border-line pt-3">
                {grp.options.map((o) => (
                  <Badge key={o.id} tone={o.isDefault ? 'accent' : 'neutral'}>
                    {getTrName(o.translations)}
                    {o.priceDelta > 0 ? ` +${formatVnd(o.priceDelta, 'vi')}` : ''}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: ITEM CREATE / EDIT WITH 7 LANGUAGE TABS */}
      {itemModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? t('admin:menu.editItem') : t('admin:menu.addItem')}
          className="fixed inset-0 z-[95] bg-ink/40 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setItemModalOpen(false)}
        >
          <form
            onSubmit={saveItem}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-surface border border-line shadow-overlay p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h2 className="font-display text-2xl text-ink">
                {editingItem ? t('admin:menu.editItem') : t('admin:menu.addItem')}
              </h2>
              <button
                type="button"
                aria-label={t('common:actions.close')}
                onClick={() => setItemModalOpen(false)}
              >
                <X size={18} strokeWidth={1.25} />
              </button>
            </div>

            {/* 7-language tabs */}
            <div className="space-y-3 border border-line p-4 bg-paper">
              <div className="flex flex-wrap gap-1.5">
                {SUPPORTED_LOCALES.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => setActiveLangTab(loc)}
                    className={`px-2.5 py-1.5 font-mono text-[11px] border ${
                      activeLangTab === loc
                        ? 'border-accent bg-accent text-paper'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    {LOCALE_LABELS[loc]} {loc === 'vi' ? '*' : ''}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                <input
                  type="text"
                  required={activeLangTab === 'vi'}
                  placeholder={`Name (${activeLangTab})`}
                  value={itemForm.translations[activeLangTab]?.name ?? ''}
                  onChange={(e) =>
                    setItemForm((f) => ({
                      ...f,
                      translations: {
                        ...f.translations,
                        [activeLangTab]: {
                          ...f.translations[activeLangTab],
                          name: e.target.value,
                        },
                      },
                    }))
                  }
                  className="w-full px-3 py-2 bg-surface border border-line text-sm"
                />
                <textarea
                  rows={2}
                  placeholder={`Description (${activeLangTab})`}
                  value={itemForm.translations[activeLangTab]?.description ?? ''}
                  onChange={(e) =>
                    setItemForm((f) => ({
                      ...f,
                      translations: {
                        ...f.translations,
                        [activeLangTab]: {
                          ...f.translations[activeLangTab],
                          description: e.target.value,
                        },
                      },
                    }))
                  }
                  className="w-full px-3 py-2 bg-surface border border-line text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-mono text-[11px] text-ink-muted mb-1">Category</label>
                <select
                  required
                  value={itemForm.categoryId}
                  onChange={(e) => setItemForm((f) => ({ ...f, categoryId: e.target.value }))}
                  className="w-full px-3 py-2 bg-paper border border-line text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getTrName(c.translations)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] text-ink-muted mb-1">Slug</label>
                <input
                  type="text"
                  required
                  value={itemForm.slug}
                  onChange={(e) => setItemForm((f) => ({ ...f, slug: e.target.value }))}
                  placeholder="uji-matcha-latte"
                  className="w-full px-3 py-2 bg-paper border border-line font-mono text-xs"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] text-ink-muted mb-1">Price (VND)</label>
                <input
                  type="number"
                  required
                  min={0}
                  step={1000}
                  value={itemForm.basePrice}
                  onChange={(e) => setItemForm((f) => ({ ...f, basePrice: Number(e.target.value) }))}
                  className="w-full px-3 py-2 bg-paper border border-line font-mono text-sm"
                />
              </div>
            </div>

            {/* Image upload */}
            <div className="flex items-center gap-4 border border-line p-3 bg-paper">
              <div className="w-16 h-20 bg-surface border border-line overflow-hidden shrink-0">
                {itemForm.imageUrl && (
                  <img src={itemForm.imageUrl} alt="" className="w-full h-full object-cover" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <label className="inline-flex items-center gap-2 px-3 py-2 border border-line bg-surface font-mono text-xs cursor-pointer hover:border-accent">
                  <Upload size={14} strokeWidth={1.25} />
                  <span>{uploading ? 'Uploading...' : t('admin:menu.uploadImage')}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleImageUpload(e)}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={itemForm.imageUrl}
                  onChange={(e) => setItemForm((f) => ({ ...f, imageUrl: e.target.value }))}
                  placeholder="/uploads/seed/..."
                  className="w-full px-2.5 py-1.5 bg-surface border border-line font-mono text-xs"
                />
              </div>
            </div>

            {/* Tags & Option Groups */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="font-mono text-[11px] uppercase text-ink-muted mb-2">Tags</p>
                <div className="flex flex-wrap gap-1.5">
                  {MENU_TAGS.map((tag) => {
                    const active = itemForm.tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setItemForm((f) => ({
                            ...f,
                            tags: active ? f.tags.filter((x) => x !== tag) : [...f.tags, tag],
                          }))
                        }
                        className={`px-2.5 py-1 border font-mono text-[11px] ${
                          active ? 'border-accent bg-accent text-paper' : 'border-line bg-paper'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="font-mono text-[11px] uppercase text-ink-muted mb-2">Option Groups</p>
                <div className="flex flex-wrap gap-1.5">
                  {optionGroups.map((og) => {
                    const active = itemForm.optionGroupIds.includes(og.id);
                    return (
                      <button
                        key={og.id}
                        type="button"
                        onClick={() =>
                          setItemForm((f) => ({
                            ...f,
                            optionGroupIds: active
                              ? f.optionGroupIds.filter((x) => x !== og.id)
                              : [...f.optionGroupIds, og.id],
                          }))
                        }
                        className={`px-2.5 py-1 border text-xs ${
                          active ? 'border-accent bg-accent-soft text-accent' : 'border-line bg-paper'
                        }`}
                      >
                        {getTrName(og.translations)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-6 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={itemForm.isAvailable}
                  onChange={(e) => setItemForm((f) => ({ ...f, isAvailable: e.target.checked }))}
                />
                <span>{t('admin:menu.inStock')}</span>
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={itemForm.isFeatured}
                  onChange={(e) => setItemForm((f) => ({ ...f, isFeatured: e.target.checked }))}
                />
                <span>{t('admin:menu.featured')}</span>
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-line">
              <Button variant="ghost" size="sm" type="button" onClick={() => setItemModalOpen(false)}>
                {t('common:actions.cancel')}
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={saving}>
                {t('common:actions.save')}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CATEGORY */}
      {catModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingCat ? 'Edit Category' : t('admin:menu.addCategory')}
          className="fixed inset-0 z-[95] bg-ink/40 flex items-center justify-center p-4"
          onClick={() => setCatModalOpen(false)}
        >
          <form
            onSubmit={saveCategory}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-surface border border-line shadow-overlay p-6 space-y-4"
          >
            <h2 className="font-display text-2xl">
              {editingCat ? 'Edit Category' : t('admin:menu.addCategory')}
            </h2>
            <input
              type="text"
              required
              placeholder="slug (e.g. seasonal-specials)"
              value={catForm.slug}
              onChange={(e) => setCatForm((f) => ({ ...f, slug: e.target.value }))}
              className="w-full px-3 py-2 bg-paper border border-line font-mono text-xs"
            />
            <div className="flex flex-wrap gap-1">
              {SUPPORTED_LOCALES.map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setCatLangTab(loc)}
                  className={`px-2 py-1 font-mono text-[11px] border ${
                    catLangTab === loc ? 'border-accent bg-accent text-paper' : 'border-line'
                  }`}
                >
                  {loc} {loc === 'vi' ? '*' : ''}
                </button>
              ))}
            </div>
            <input
              type="text"
              required={catLangTab === 'vi'}
              placeholder={`Category name (${catLangTab})`}
              value={catForm.names[catLangTab] ?? ''}
              onChange={(e) =>
                setCatForm((f) => ({ ...f, names: { ...f.names, [catLangTab]: e.target.value } }))
              }
              className="w-full px-3 py-2 bg-paper border border-line text-sm"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" size="sm" type="button" onClick={() => setCatModalOpen(false)}>
                {t('common:actions.cancel')}
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={saving}>
                {t('common:actions.save')}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: OPTION GROUP */}
      {optModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={editingOptGroup ? 'Edit Option Group' : t('admin:menu.addOptionGroup')}
          className="fixed inset-0 z-[95] bg-ink/40 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setOptModalOpen(false)}
        >
          <form
            onSubmit={saveOptionGroup}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-surface border border-line shadow-overlay p-6 space-y-4"
          >
            <h2 className="font-display text-2xl">
              {editingOptGroup ? 'Edit Option Group' : t('admin:menu.addOptionGroup')}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="key (e.g. syrup)"
                value={optForm.key}
                onChange={(e) => setOptForm((f) => ({ ...f, key: e.target.value }))}
                className="px-3 py-2 bg-paper border border-line font-mono text-xs"
              />
              <select
                value={optForm.selectionType}
                onChange={(e) =>
                  setOptForm((f) => ({
                    ...f,
                    selectionType: e.target.value as 'SINGLE' | 'MULTI',
                  }))
                }
                className="px-3 py-2 bg-paper border border-line text-sm"
              >
                <option value="SINGLE">SINGLE</option>
                <option value="MULTI">MULTI</option>
              </select>
              <input
                type="text"
                required
                placeholder="Tên tiếng Việt *"
                value={optForm.viName}
                onChange={(e) => setOptForm((f) => ({ ...f, viName: e.target.value }))}
                className="px-3 py-2 bg-paper border border-line text-sm"
              />
              <input
                type="text"
                placeholder="English name"
                value={optForm.enName}
                onChange={(e) => setOptForm((f) => ({ ...f, enName: e.target.value }))}
                className="px-3 py-2 bg-paper border border-line text-sm"
              />
            </div>

            <div className="space-y-2 border-t border-line pt-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase text-ink-muted">Options</span>
                <button
                  type="button"
                  onClick={() =>
                    setOptForm((f) => ({
                      ...f,
                      options: [
                        ...f.options,
                        {
                          key: `opt-${f.options.length + 1}`,
                          viName: '',
                          enName: '',
                          priceDelta: 0,
                          isDefault: false,
                        },
                      ],
                    }))
                  }
                  className="font-mono text-xs text-accent underline"
                >
                  + Add option
                </button>
              </div>
              {optForm.options.map((opt, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    required
                    placeholder="VI name *"
                    value={opt.viName}
                    onChange={(e) =>
                      setOptForm((f) => ({
                        ...f,
                        options: f.options.map((x, idx) =>
                          idx === i ? { ...x, viName: e.target.value } : x,
                        ),
                      }))
                    }
                    className="col-span-5 px-2 py-1.5 bg-paper border border-line text-xs"
                  />
                  <input
                    type="text"
                    placeholder="EN name"
                    value={opt.enName}
                    onChange={(e) =>
                      setOptForm((f) => ({
                        ...f,
                        options: f.options.map((x, idx) =>
                          idx === i ? { ...x, enName: e.target.value } : x,
                        ),
                      }))
                    }
                    className="col-span-4 px-2 py-1.5 bg-paper border border-line text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={opt.priceDelta}
                    onChange={(e) =>
                      setOptForm((f) => ({
                        ...f,
                        options: f.options.map((x, idx) =>
                          idx === i ? { ...x, priceDelta: Number(e.target.value) } : x,
                        ),
                      }))
                    }
                    className="col-span-2 px-2 py-1.5 bg-paper border border-line font-mono text-xs"
                  />
                  <button
                    type="button"
                    disabled={optForm.options.length <= 1}
                    onClick={() =>
                      setOptForm((f) => ({
                        ...f,
                        options: f.options.filter((_, idx) => idx !== i),
                      }))
                    }
                    className="col-span-1 text-danger disabled:opacity-30"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-line">
              <Button variant="ghost" size="sm" type="button" onClick={() => setOptModalOpen(false)}>
                {t('common:actions.cancel')}
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={saving}>
                {t('common:actions.save')}
              </Button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteConfirm)}
        title={deleteConfirm?.label ?? ''}
        description={t('admin:menu.deleteConfirm')}
        confirmLabel={t('common:actions.confirm')}
        cancelLabel={t('common:actions.cancel')}
        danger
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}
