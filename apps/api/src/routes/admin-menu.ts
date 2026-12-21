import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import {
  MENU_TAGS,
  OPTION_SELECTION_TYPES,
  SUPPORTED_LOCALES,
} from '@komorebi/shared';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../middleware/error.js';

export const adminMenuRouter = Router();

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB max per spec 5.6
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError(400, 'INVALID_FILE_TYPE', 'Only JPG, PNG, and WebP images are allowed'));
    }
  },
});

const localeSchema = z.enum(SUPPORTED_LOCALES);

const categoryTranslationInput = z.object({
  locale: localeSchema,
  name: z.string().trim().min(1).max(120),
});

const categoryUpsertSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens'),
  sortOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  translations: z
    .array(categoryTranslationInput)
    .refine((arr) => arr.some((t) => t.locale === 'vi' && t.name.length > 0), {
      message: 'Vietnamese translation (vi) is required',
    }),
});

const menuItemTranslationInput = z.object({
  locale: localeSchema,
  name: z.string().trim().min(1).max(140),
  description: z.string().trim().max(600).default(''),
});

const menuItemUpsertSchema = z.object({
  categoryId: z.string().min(1),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens'),
  basePrice: z.number().int().min(0).max(10000000),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (v) => v === '' || /^(\/uploads\/[A-Za-z0-9._/-]+|https?:\/\/[^\s]+)$/.test(v),
      'Image URL must be an /uploads/ path or valid http(s) URL',
    )
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional(),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(0).default(0),
  tags: z.array(z.enum(MENU_TAGS)).default([]),
  optionGroupIds: z.array(z.string().min(1)).default([]),
  translations: z
    .array(menuItemTranslationInput)
    .refine((arr) => arr.some((t) => t.locale === 'vi' && t.name.length > 0), {
      message: 'Vietnamese translation (vi) is required',
    }),
});

const optionGroupUpsertSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-z0-9-]+$/),
  selectionType: z.enum(OPTION_SELECTION_TYPES).default('SINGLE'),
  isRequired: z.boolean().default(false),
  minSelect: z.number().int().min(0).max(20).default(0),
  maxSelect: z.number().int().min(1).max(20).default(1),
  sortOrder: z.number().int().min(0).default(0),
  translations: z
    .array(categoryTranslationInput)
    .refine((arr) => arr.some((t) => t.locale === 'vi' && t.name.length > 0), {
      message: 'Vietnamese translation (vi) is required',
    }),
  options: z
    .array(
      z.object({
        id: z.string().optional(),
        key: z.string().trim().min(1).max(64),
        priceDelta: z.number().int().min(0).max(5000000).default(0),
        isDefault: z.boolean().default(false),
        sortOrder: z.number().int().min(0).default(0),
        translations: z
          .array(categoryTranslationInput)
          .refine((arr) => arr.some((t) => t.locale === 'vi' && t.name.length > 0), {
            message: 'Vietnamese translation (vi) is required for each option',
          }),
      }),
    )
    .min(1),
});

const reorderSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

// === IMAGE UPLOAD (multer + sharp resize <= 1200px) ===
adminMenuRouter.post('/uploads/image', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new AppError(400, 'NO_FILE', 'Image file is required');
    }

    // Verify actual image magic bytes via sharp metadata (corrupt/spoofed files must return 400, not 500)
    let meta: sharp.Metadata;
    try {
      meta = await sharp(req.file.buffer).metadata();
    } catch {
      throw new AppError(400, 'INVALID_IMAGE', 'Unsupported or corrupted image file');
    }
    if (!meta.format || !['jpeg', 'png', 'webp'].includes(meta.format)) {
      throw new AppError(400, 'INVALID_IMAGE', 'Unsupported or corrupted image file');
    }

    const menuUploadDir = path.join(env.UPLOAD_DIR, 'menu');
    await fs.mkdir(menuUploadDir, { recursive: true });
    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.webp`;
    const targetPath = path.join(menuUploadDir, filename);

    await sharp(req.file.buffer)
      .rotate()
      .resize(1200, 1200, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile(targetPath);

    res.status(201).json({ url: `/uploads/menu/${filename}` });
  } catch (err) {
    next(err);
  }
});

// === CATEGORIES ===
adminMenuRouter.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        translations: true,
        _count: { select: { items: true } },
      },
    });
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.post('/categories', async (req, res, next) => {
  try {
    const data = categoryUpsertSchema.parse(req.body);
    const created = await prisma.category.create({
      data: {
        slug: data.slug,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
        translations: {
          create: data.translations,
        },
      },
      include: { translations: true, _count: { select: { items: true } } },
    });
    res.status(201).json({ category: created });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.patch('/categories/:id', async (req, res, next) => {
  try {
    const data = categoryUpsertSchema.partial().parse(req.body);
    const id = req.params.id;
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Category not found');

    const updated = await prisma.$transaction(async (tx) => {
      if (data.translations) {
        await tx.categoryTranslation.deleteMany({ where: { categoryId: id } });
      }
      return tx.category.update({
        where: { id },
        data: {
          ...(data.slug !== undefined ? { slug: data.slug } : {}),
          ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          ...(data.translations ? { translations: { create: data.translations } } : {}),
        },
        include: { translations: true, _count: { select: { items: true } } },
      });
    });

    res.json({ category: updated });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.delete('/categories/:id', async (req, res, next) => {
  try {
    const count = await prisma.menuItem.count({ where: { categoryId: req.params.id } });
    if (count > 0) {
      throw new AppError(
        409,
        'CATEGORY_NOT_EMPTY',
        'Move or delete items inside this category before removing it',
      );
    }
    await prisma.category.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.post('/categories/reorder', async (req, res, next) => {
  try {
    const { ids } = reorderSchema.parse(req.body);
    await prisma.$transaction(
      ids.map((id, idx) =>
        prisma.category.update({ where: { id }, data: { sortOrder: idx + 1 } }),
      ),
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// === MENU ITEMS ===
adminMenuRouter.get('/menu-items', async (_req, res, next) => {
  try {
    const items = await prisma.menuItem.findMany({
      orderBy: [{ category: { sortOrder: 'asc' } }, { sortOrder: 'asc' }],
      include: {
        translations: true,
        category: { include: { translations: true } },
        optionGroups: { orderBy: { sortOrder: 'asc' } },
      },
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.post('/menu-items', async (req, res, next) => {
  try {
    const data = menuItemUpsertSchema.parse(req.body);
    const created = await prisma.menuItem.create({
      data: {
        categoryId: data.categoryId,
        slug: data.slug,
        basePrice: data.basePrice,
        imageUrl: data.imageUrl ?? null,
        isAvailable: data.isAvailable,
        isFeatured: data.isFeatured,
        sortOrder: data.sortOrder,
        tags: data.tags,
        translations: { create: data.translations },
        optionGroups: {
          create: data.optionGroupIds.map((optionGroupId, idx) => ({
            optionGroupId,
            sortOrder: idx + 1,
          })),
        },
      },
      include: {
        translations: true,
        category: { include: { translations: true } },
        optionGroups: { orderBy: { sortOrder: 'asc' } },
      },
    });
    res.status(201).json({ item: created });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.patch('/menu-items/:id', async (req, res, next) => {
  try {
    const data = menuItemUpsertSchema.partial().parse(req.body);
    const id = req.params.id;
    const existing = await prisma.menuItem.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'MENU_ITEM_NOT_FOUND', 'Menu item not found');

    const updated = await prisma.$transaction(async (tx) => {
      if (data.translations) {
        await tx.menuItemTranslation.deleteMany({ where: { menuItemId: id } });
      }
      if (data.optionGroupIds) {
        await tx.menuItemOptionGroup.deleteMany({ where: { menuItemId: id } });
      }
      return tx.menuItem.update({
        where: { id },
        data: {
          ...(data.categoryId !== undefined ? { categoryId: data.categoryId } : {}),
          ...(data.slug !== undefined ? { slug: data.slug } : {}),
          ...(data.basePrice !== undefined ? { basePrice: data.basePrice } : {}),
          ...(data.imageUrl !== undefined ? { imageUrl: data.imageUrl } : {}),
          ...(data.isAvailable !== undefined ? { isAvailable: data.isAvailable } : {}),
          ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
          ...(data.sortOrder !== undefined ? { sortOrder: data.sortOrder } : {}),
          ...(data.tags !== undefined ? { tags: data.tags } : {}),
          ...(data.translations ? { translations: { create: data.translations } } : {}),
          ...(data.optionGroupIds
            ? {
                optionGroups: {
                  create: data.optionGroupIds.map((optionGroupId, idx) => ({
                    optionGroupId,
                    sortOrder: idx + 1,
                  })),
                },
              }
            : {}),
        },
        include: {
          translations: true,
          category: { include: { translations: true } },
          optionGroups: { orderBy: { sortOrder: 'asc' } },
        },
      });
    });

    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.patch('/menu-items/:id/availability', async (req, res, next) => {
  try {
    const { isAvailable } = z.object({ isAvailable: z.boolean() }).parse(req.body);
    const updated = await prisma.menuItem.update({
      where: { id: req.params.id },
      data: { isAvailable },
      include: { translations: true },
    });
    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.delete('/menu-items/:id', async (req, res, next) => {
  try {
    await prisma.menuItem.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.post('/menu-items/reorder', async (req, res, next) => {
  try {
    const { ids } = reorderSchema.parse(req.body);
    await prisma.$transaction(
      ids.map((id, idx) =>
        prisma.menuItem.update({ where: { id }, data: { sortOrder: idx + 1 } }),
      ),
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// === OPTION GROUPS ===
adminMenuRouter.get('/option-groups', async (_req, res, next) => {
  try {
    const optionGroups = await prisma.optionGroup.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        translations: true,
        options: {
          orderBy: { sortOrder: 'asc' },
          include: { translations: true },
        },
        _count: { select: { menuItems: true } },
      },
    });
    res.json({ optionGroups });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.post('/option-groups', async (req, res, next) => {
  try {
    const data = optionGroupUpsertSchema.parse(req.body);
    const created = await prisma.optionGroup.create({
      data: {
        key: data.key,
        selectionType: data.selectionType,
        isRequired: data.isRequired,
        minSelect: data.minSelect,
        maxSelect: data.maxSelect,
        sortOrder: data.sortOrder,
        translations: { create: data.translations },
        options: {
          create: data.options.map((opt, idx) => ({
            key: opt.key,
            priceDelta: opt.priceDelta,
            isDefault: opt.isDefault,
            sortOrder: opt.sortOrder || idx + 1,
            translations: { create: opt.translations },
          })),
        },
      },
      include: {
        translations: true,
        options: { orderBy: { sortOrder: 'asc' }, include: { translations: true } },
        _count: { select: { menuItems: true } },
      },
    });
    res.status(201).json({ optionGroup: created });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.patch('/option-groups/:id', async (req, res, next) => {
  try {
    const data = optionGroupUpsertSchema.parse(req.body);
    const id = req.params.id;
    const existing = await prisma.optionGroup.findUnique({ where: { id } });
    if (!existing) throw new AppError(404, 'OPTION_GROUP_NOT_FOUND', 'Option group not found');

    const updated = await prisma.$transaction(async (tx) => {
      await tx.optionGroupTranslation.deleteMany({ where: { optionGroupId: id } });
      await tx.option.deleteMany({ where: { optionGroupId: id } });

      return tx.optionGroup.update({
        where: { id },
        data: {
          key: data.key,
          selectionType: data.selectionType,
          isRequired: data.isRequired,
          minSelect: data.minSelect,
          maxSelect: data.maxSelect,
          sortOrder: data.sortOrder,
          translations: { create: data.translations },
          options: {
            create: data.options.map((opt, idx) => ({
              key: opt.key,
              priceDelta: opt.priceDelta,
              isDefault: opt.isDefault,
              sortOrder: opt.sortOrder || idx + 1,
              translations: { create: opt.translations },
            })),
          },
        },
        include: {
          translations: true,
          options: { orderBy: { sortOrder: 'asc' }, include: { translations: true } },
          _count: { select: { menuItems: true } },
        },
      });
    });

    res.json({ optionGroup: updated });
  } catch (err) {
    next(err);
  }
});

adminMenuRouter.delete('/option-groups/:id', async (req, res, next) => {
  try {
    await prisma.optionGroup.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
