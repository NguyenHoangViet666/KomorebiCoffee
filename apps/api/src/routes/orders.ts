import { Router } from 'express';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import {
  createOrderSchema,
  DEMO_TEST_CARDS,
  mockPaymentSchema,
  normalizeLocale,
  resolveTranslation,
} from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { getShopSettings, isShopOpenNow } from '../lib/settings.js';
import { emitOrderCreated, emitOrderUpdated } from '../lib/socket.js';
import { evaluateVoucher } from '../lib/vouchers.js';
import { AppError } from '../middleware/error.js';

export const ordersRouter = Router();

const orderCreateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many orders submitted. Please wait a few minutes.',
      },
    });
  },
});

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 40,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many payment attempts. Please try again shortly.',
      },
    });
  },
});

async function generateDailyOrderCode(): Promise<string> {
  const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const yy = String(vnNow.getUTCFullYear()).slice(-2);
  const mm = String(vnNow.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(vnNow.getUTCDate()).padStart(2, '0');
  const prefix = `KMB-${yy}${mm}${dd}-`;

  const latest = await prisma.order.findFirst({
    where: { code: { startsWith: prefix } },
    orderBy: { code: 'desc' },
    select: { code: true },
  });

  const lastNum = latest ? Number(latest.code.slice(prefix.length)) || 0 : 0;
  return `${prefix}${String(lastNum + 1).padStart(3, '0')}`;
}

export const ORDER_DETAIL_INCLUDE = {
  items: { orderBy: { createdAt: 'asc' as const } },
  statusHistory: {
    orderBy: { createdAt: 'asc' as const },
    include: { changedBy: { select: { id: true, name: true, role: true } } },
  },
  payments: { orderBy: { createdAt: 'desc' as const } },
  table: { select: { id: true, code: true, name: true, area: true, qrToken: true } },
};

ordersRouter.post('/orders', orderCreateLimiter, async (req, res, next) => {
  try {
    const input = createOrderSchema.parse(req.body);
    const settings = await getShopSettings();

    if (!isShopOpenNow(settings)) {
      throw new AppError(409, 'SHOP_CLOSED', 'Komorebi Coffee is currently closed for new orders');
    }

    let table: { id: string; code: string; name: string; qrToken: string } | null = null;
    if (input.type === 'DINE_IN') {
      const foundTable = await prisma.diningTable.findUnique({
        where: { qrToken: input.tableQrToken! },
        select: { id: true, code: true, name: true, qrToken: true, isActive: true },
      });
      if (!foundTable || !foundTable.isActive) {
        throw new AppError(404, 'INVALID_TABLE_QR', 'Table QR token is invalid or inactive');
      }
      table = foundTable;
    }

    // Fetch all requested menu items with attached option groups & translations from DB
    const uniqueItemIds = Array.from(new Set(input.items.map((i) => i.menuItemId)));
    const dbItems = await prisma.menuItem.findMany({
      where: { id: { in: uniqueItemIds } },
      include: {
        translations: true,
        optionGroups: {
          include: {
            optionGroup: {
              include: {
                translations: true,
                options: { include: { translations: true } },
              },
            },
          },
        },
      },
    });
    const itemMap = new Map(dbItems.map((m) => [m.id, m]));
    const locale = normalizeLocale(input.locale);

    let subtotal = 0;
    const preparedItems: Array<{
      menuItemId: string;
      nameSnapshot: string;
      unitPrice: number;
      quantity: number;
      optionsSnapshot: Array<{ group: string; name: string; priceDelta: number }>;
      note: string | null;
      lineTotal: number;
    }> = [];

    for (const reqItem of input.items) {
      const dbItem = itemMap.get(reqItem.menuItemId);
      if (!dbItem) {
        throw new AppError(404, 'MENU_ITEM_NOT_FOUND', `Menu item ${reqItem.menuItemId} not found`);
      }
      if (!dbItem.isAvailable) {
        const tr = resolveTranslation(dbItem.translations, locale);
        throw new AppError(
          409,
          'ITEM_UNAVAILABLE',
          `${tr?.name ?? dbItem.slug} is currently sold out`,
        );
      }

      const attachedGroups = dbItem.optionGroups.map((l) => l.optionGroup);
      const validOptionMap = new Map<
        string,
        {
          groupId: string;
          groupName: string;
          optionName: string;
          priceDelta: number;
        }
      >();

      for (const grp of attachedGroups) {
        const grpTr = resolveTranslation(grp.translations, locale);
        for (const opt of grp.options) {
          const optTr = resolveTranslation(opt.translations, locale);
          validOptionMap.set(opt.id, {
            groupId: grp.id,
            groupName: grpTr?.name ?? grp.key,
            optionName: optTr?.name ?? opt.key,
            priceDelta: opt.priceDelta,
          });
        }
      }

      const uniqueOptionIds = Array.from(new Set(reqItem.selectedOptionIds));
      const countByGroup = new Map<string, number>();
      const optionsSnapshot: Array<{ group: string; name: string; priceDelta: number }> = [];
      let optionsDelta = 0;

      for (const optId of uniqueOptionIds) {
        const meta = validOptionMap.get(optId);
        if (!meta) {
          throw new AppError(
            400,
            'INVALID_OPTION',
            `Selected option ${optId} does not belong to this menu item`,
          );
        }
        countByGroup.set(meta.groupId, (countByGroup.get(meta.groupId) ?? 0) + 1);
        optionsDelta += meta.priceDelta;
        optionsSnapshot.push({
          group: meta.groupName,
          name: meta.optionName,
          priceDelta: meta.priceDelta,
        });
      }

      // Enforce group min/max constraints server-side
      for (const grp of attachedGroups) {
        const count = countByGroup.get(grp.id) ?? 0;
        const minReq = grp.isRequired ? Math.max(1, grp.minSelect) : grp.minSelect;
        if (count < minReq) {
          // If client omitted a required group that has a default option, auto-apply default only? No, reject cleanly unless default was sent by client!
          throw new AppError(
            400,
            'MISSING_REQUIRED_OPTION',
            `Option group "${grp.key}" requires at least ${minReq} selection(s)`,
          );
        }
        if (grp.selectionType === 'SINGLE' && count > 1) {
          throw new AppError(
            400,
            'TOO_MANY_OPTIONS',
            `Option group "${grp.key}" allows only 1 selection`,
          );
        }
        if (grp.maxSelect > 0 && count > grp.maxSelect) {
          throw new AppError(
            400,
            'TOO_MANY_OPTIONS',
            `Option group "${grp.key}" allows at most ${grp.maxSelect} selection(s)`,
          );
        }
      }

      const itemTr = resolveTranslation(dbItem.translations, locale);
      const unitPrice = dbItem.basePrice + optionsDelta;
      const lineTotal = unitPrice * reqItem.quantity;
      subtotal += lineTotal;

      preparedItems.push({
        menuItemId: dbItem.id,
        nameSnapshot: itemTr?.name ?? dbItem.slug,
        unitPrice,
        quantity: reqItem.quantity,
        optionsSnapshot,
        note: reqItem.note ?? null,
        lineTotal,
      });
    }

    let voucherId: string | null = null;
    let voucherCode: string | null = null;
    let voucherMaxUses: number | null = null;
    let discountAmount = 0;

    if (input.voucherCode && input.voucherCode.trim().length > 0) {
      const evaluated = await evaluateVoucher(input.voucherCode, subtotal);
      voucherId = evaluated.voucher.id;
      voucherCode = evaluated.voucher.code;
      voucherMaxUses = evaluated.voucher.maxUses;
      discountAmount = evaluated.discountAmount;
    }

    const deliveryFee =
      input.type === 'DELIVERY'
        ? subtotal >= settings.freeDeliveryThreshold
          ? 0
          : settings.deliveryFee
        : 0;
    const total = Math.max(0, subtotal - discountAmount) + deliveryFee;

    const trackingToken = crypto.randomBytes(16).toString('hex'); // 32 hex chars

    // Create order (and atomically consume voucher via conditional SQL update to prevent TOCTOU race)
    let createdOrder = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const code = await generateDailyOrderCode();
      try {
        createdOrder = await prisma.$transaction(async (tx) => {
          if (voucherId) {
            const updatedVoucher = await tx.voucher.updateMany({
              where: {
                id: voucherId,
                isActive: true,
                ...(voucherMaxUses !== null ? { usedCount: { lt: voucherMaxUses } } : {}),
              },
              data: { usedCount: { increment: 1 } },
            });
            if (updatedVoucher.count === 0) {
              throw new AppError(400, 'VOUCHER_EXHAUSTED', 'This promo code is no longer available');
            }
          }

          return tx.order.create({
            data: {
              code,
              type: input.type,
              status: 'PENDING',
              userId: req.user?.id ?? null,
              tableId: table?.id ?? null,
              customerName:
                input.customerName?.trim() || (table ? table.name : req.user?.name ?? 'Guest'),
              phone: input.phone?.trim() || req.user?.phone || null,
              address: input.type === 'DELIVERY' ? input.address?.trim() ?? null : null,
              note: input.note?.trim() || null,
              scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
              subtotal,
              voucherCode,
              discountAmount,
              deliveryFee,
              total,
              paymentMethod: input.paymentMethod,
              paymentStatus: 'UNPAID',
              trackingToken,
              locale,
              items: {
                create: preparedItems,
              },
              statusHistory: {
                create: {
                  fromStatus: null,
                  toStatus: 'PENDING',
                  changedByUserId: req.user?.id ?? null,
                },
              },
              payments:
                input.paymentMethod === 'CASH'
                  ? {
                      create: {
                        method: 'CASH',
                        amount: total,
                        status: 'UNPAID',
                        providerRef: 'CASH',
                      },
                    }
                  : undefined,
            },
            include: ORDER_DETAIL_INCLUDE,
          });
        });
        break;
      } catch (err: unknown) {
        if (err instanceof AppError) throw err;
        const prismaErr = err as { code?: string };
        if (prismaErr?.code === 'P2002' && attempt < 2) {
          continue;
        }
        throw err;
      }
    }

    if (!createdOrder) {
      throw new AppError(500, 'ORDER_CREATION_FAILED', 'Could not generate unique order code');
    }

    emitOrderCreated(createdOrder);
    if (table) {
      emitOrderUpdated(createdOrder, createdOrder.trackingToken, table.qrToken);
    }

    res.status(201).json({
      id: createdOrder.id,
      code: createdOrder.code,
      trackingToken: createdOrder.trackingToken,
      order: createdOrder,
    });
  } catch (err) {
    next(err);
  }
});

ordersRouter.get('/orders/track/:trackingToken', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { trackingToken: req.params.trackingToken },
      include: ORDER_DETAIL_INCLUDE,
    });

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }

    res.json({ order });
  } catch (err) {
    next(err);
  }
});

ordersRouter.post('/orders/track/:trackingToken/cancel', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { trackingToken: req.params.trackingToken },
      include: { table: { select: { qrToken: true } } },
    });

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }

    if (order.status !== 'PENDING') {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        'Orders can only be cancelled by guests while still PENDING',
      );
    }

    const shouldRefund = order.paymentStatus === 'PAID';
    const updated = await prisma.$transaction(async (tx) => {
      if (order.voucherCode) {
        await tx.voucher.updateMany({
          where: { code: order.voucherCode, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
      }

      return tx.order.update({
        where: { id: order.id },
        data: {
          status: 'CANCELLED',
          ...(shouldRefund
            ? {
                paymentStatus: 'REFUNDED',
                payments: {
                  create: {
                    method: order.paymentMethod,
                    amount: order.total,
                    status: 'REFUNDED',
                    providerRef: 'GUEST-CANCEL-REFUND',
                  },
                },
              }
            : {}),
          statusHistory: {
            create: {
              fromStatus: order.status,
              toStatus: 'CANCELLED',
              changedByUserId: req.user?.id ?? null,
            },
          },
        },
        include: ORDER_DETAIL_INCLUDE,
      });
    });

    emitOrderUpdated(updated, updated.trackingToken, order.table?.qrToken);
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

ordersRouter.post('/payments/:orderId/mock', paymentLimiter, async (req, res, next) => {
  try {
    const payload = mockPaymentSchema.parse(req.body);
    const order = await prisma.order.findUnique({
      where: { id: req.params.orderId },
      include: { table: { select: { qrToken: true } } },
    });

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    }
    if (order.status === 'CANCELLED') {
      throw new AppError(409, 'ORDER_CANCELLED', 'Cannot pay for a cancelled order');
    }
    if (order.paymentStatus === 'PAID') {
      throw new AppError(409, 'ALREADY_PAID', 'This order is already paid');
    }

    if (payload.method === 'MOCK_CARD') {
      const digits = (payload.cardNumber ?? '').replace(/[\s-]/g, '');
      if (digits !== DEMO_TEST_CARDS.SUCCESS && digits !== DEMO_TEST_CARDS.FAIL) {
        throw new AppError(
          400,
          'ONLY_TEST_CARDS_ALLOWED',
          'Chỉ dùng thẻ test (4242 4242 4242 4242 hoặc 4000 0000 0000 0002)',
        );
      }

      const last4 = digits.slice(-4); // Never store full card numbers!
      const isSuccess = digits === DEMO_TEST_CARDS.SUCCESS;

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentMethod: 'MOCK_CARD',
          paymentStatus: isSuccess ? 'PAID' : 'FAILED',
          payments: {
            create: {
              method: 'MOCK_CARD',
              amount: order.total,
              status: isSuccess ? 'PAID' : 'FAILED',
              providerRef: last4,
            },
          },
        },
        include: ORDER_DETAIL_INCLUDE,
      });

      emitOrderUpdated(updated, updated.trackingToken, order.table?.qrToken);

      if (!isSuccess) {
        res.status(402).json({
          error: {
            code: 'PAYMENT_FAILED',
            message: 'Demo card declined. Order remains PENDING and you may retry.',
          },
          order: updated,
        });
        return;
      }

      res.json({ ok: true, paymentStatus: 'PAID', order: updated });
      return;
    }

    // MOCK_EWALLET
    const providerRef = `KOMOREBI-DEMO-${order.code}`;
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentMethod: 'MOCK_EWALLET',
        paymentStatus: 'PAID',
        payments: {
          create: {
            method: 'MOCK_EWALLET',
            amount: order.total,
            status: 'PAID',
            providerRef,
          },
        },
      },
      include: ORDER_DETAIL_INCLUDE,
    });

    emitOrderUpdated(updated, updated.trackingToken, order.table?.qrToken);
    res.json({ ok: true, paymentStatus: 'PAID', providerRef, order: updated });
  } catch (err) {
    next(err);
  }
});
