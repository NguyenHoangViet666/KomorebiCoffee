import { Router, type Request } from 'express';
import {
  normalizeLocale,
  resolveTranslation,
  type SupportedLocale,
} from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { getShopSettings, isShopOpenNow } from '../lib/settings.js';
import { AppError } from '../middleware/error.js';

export const publicRouter = Router();

export function resolveRequestLocale(req: Request): SupportedLocale {
  const queryLang = typeof req.query.lang === 'string' ? req.query.lang : undefined;
  if (queryLang) return normalizeLocale(queryLang);
  const acceptLang = req.headers['accept-language'];
  if (typeof acceptLang === 'string' && acceptLang.length > 0) {
    return normalizeLocale(acceptLang.split(',')[0]);
  }
  return 'vi';
}

function serializeOptionGroup(
  group: {
    id: string;
    key: string;
    selectionType: string;
    isRequired: boolean;
    minSelect: number;
    maxSelect: number;
    sortOrder: number;
    translations: Array<{ locale: string; name: string }>;
    options: Array<{
      id: string;
      key: string;
      priceDelta: number;
      isDefault: boolean;
      sortOrder: number;
      translations: Array<{ locale: string; name: string }>;
    }>;
  },
  locale: SupportedLocale,
) {
  const gTr = resolveTranslation(group.translations, locale);
  return {
    id: group.id,
    key: group.key,
    name: gTr?.name ?? group.key,
    selectionType: group.selectionType,
    isRequired: group.isRequired,
    minSelect: group.minSelect,
    maxSelect: group.maxSelect,
    sortOrder: group.sortOrder,
    options: group.options
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((opt) => {
        const oTr = resolveTranslation(opt.translations, locale);
        return {
          id: opt.id,
          key: opt.key,
          name: oTr?.name ?? opt.key,
          priceDelta: opt.priceDelta,
          isDefault: opt.isDefault,
          sortOrder: opt.sortOrder,
        };
      }),
  };
}

publicRouter.get('/settings/public', async (_req, res, next) => {
  try {
    const settings = await getShopSettings();
    res.json({
      shopName: settings.shopName,
      address: settings.address,
      phone: settings.phone,
      openingHours: settings.openingHours,
      deliveryFee: settings.deliveryFee,
      freeDeliveryThreshold: settings.freeDeliveryThreshold,
      forceOpen: settings.forceOpen,
      isOpen: isShopOpenNow(settings),
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/menu', async (req, res, next) => {
  try {
    const locale = resolveRequestLocale(req);
    const [categories, reviewAggs] = await Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          translations: true,
          items: {
            orderBy: { sortOrder: 'asc' },
            include: {
              translations: true,
              optionGroups: {
                orderBy: { sortOrder: 'asc' },
                include: {
                  optionGroup: {
                    include: {
                      translations: true,
                      options: {
                        orderBy: { sortOrder: 'asc' },
                        include: { translations: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.review.groupBy({
        by: ['menuItemId'],
        _avg: { rating: true },
        _count: { rating: true },
      }),
    ]);

    const ratingMap = new Map(
      reviewAggs.map((r) => [
        r.menuItemId,
        {
          avg: r._avg.rating ? Math.round(r._avg.rating * 10) / 10 : 0,
          count: r._count.rating,
        },
      ]),
    );

    const data = categories.map((cat) => {
      const catTr = resolveTranslation(cat.translations, locale);
      return {
        id: cat.id,
        slug: cat.slug,
        sortOrder: cat.sortOrder,
        name: catTr?.name ?? cat.slug,
        items: cat.items.map((item) => {
          const itemTr = resolveTranslation(item.translations, locale);
          const rating = ratingMap.get(item.id);
          return {
            id: item.id,
            categoryId: item.categoryId,
            categorySlug: cat.slug,
            slug: item.slug,
            name: itemTr?.name ?? item.slug,
            description: itemTr?.description ?? '',
            basePrice: item.basePrice,
            imageUrl: item.imageUrl,
            isAvailable: item.isAvailable,
            isFeatured: item.isFeatured,
            sortOrder: item.sortOrder,
            tags: Array.isArray(item.tags) ? (item.tags as string[]) : [],
            ratingAvg: rating?.avg ?? 0,
            ratingCount: rating?.count ?? 0,
            optionGroups: item.optionGroups.map((link) =>
              serializeOptionGroup(link.optionGroup, locale),
            ),
          };
        }),
      };
    });

    res.json({ locale, categories: data });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/menu/items/:slug', async (req, res, next) => {
  try {
    const locale = resolveRequestLocale(req);
    const item = await prisma.menuItem.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: { include: { translations: true } },
        translations: true,
        optionGroups: {
          orderBy: { sortOrder: 'asc' },
          include: {
            optionGroup: {
              include: {
                translations: true,
                options: {
                  orderBy: { sortOrder: 'asc' },
                  include: { translations: true },
                },
              },
            },
          },
        },
      },
    });

    if (!item) {
      throw new AppError(404, 'MENU_ITEM_NOT_FOUND', 'Menu item not found');
    }

    const itemTr = resolveTranslation(item.translations, locale);
    const catTr = resolveTranslation(item.category.translations, locale);

    res.json({
      locale,
      item: {
        id: item.id,
        categoryId: item.categoryId,
        categorySlug: item.category.slug,
        categoryName: catTr?.name ?? item.category.slug,
        slug: item.slug,
        name: itemTr?.name ?? item.slug,
        description: itemTr?.description ?? '',
        basePrice: item.basePrice,
        imageUrl: item.imageUrl,
        isAvailable: item.isAvailable,
        isFeatured: item.isFeatured,
        sortOrder: item.sortOrder,
        tags: Array.isArray(item.tags) ? (item.tags as string[]) : [],
        optionGroups: item.optionGroups.map((link) =>
          serializeOptionGroup(link.optionGroup, locale),
        ),
      },
    });
  } catch (err) {
    next(err);
  }
});
