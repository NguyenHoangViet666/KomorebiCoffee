import { z } from 'zod';
import {
  MENU_TAGS,
  OPTION_SELECTION_TYPES,
  ORDER_STATUSES,
  ORDER_TYPES,
  PAYMENT_METHODS,
  RESERVATION_STATUSES,
  SUPPORTED_LOCALES,
  USER_ROLES,
} from './constants.js';

export const localeSchema = z.enum(SUPPORTED_LOCALES);
export const userRoleSchema = z.enum(USER_ROLES);
export const orderTypeSchema = z.enum(ORDER_TYPES);
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);
export const optionSelectionTypeSchema = z.enum(OPTION_SELECTION_TYPES);
export const reservationStatusSchema = z.enum(RESERVATION_STATUSES);
export const menuTagSchema = z.enum(MENU_TAGS);

// Vietnamese phone number validation: 03/05/07/08/09 + 8 digits, or +84 + 9 digits
export const vnPhoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s.-]/g, ''))
  .refine((v) => /^(0[35789]\d{8}|\+84[35789]\d{8})$/.test(v), {
    message: 'INVALID_VN_PHONE',
  });

export const registerSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
  name: z.string().trim().min(1).max(100),
  phone: vnPhoneSchema.optional().or(z.literal('')).transform((v) => (v === '' ? undefined : v)),
  locale: localeSchema.optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(72),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phone: vnPhoneSchema.optional().or(z.literal('')).transform((v) => (v === '' ? null : v)),
  locale: localeSchema.optional(),
  savedAddress: z.string().trim().max(300).nullable().optional(),
});

export const orderItemInputSchema = z.object({
  menuItemId: z.string().min(1),
  quantity: z.number().int().min(1).max(50),
  selectedOptionIds: z.array(z.string().min(1)).default([]),
  note: z.string().trim().max(240).optional(),
});

export const createOrderSchema = z
  .object({
    type: orderTypeSchema,
    tableQrToken: z.string().min(1).optional(),
    customerName: z.string().trim().max(100).optional(),
    phone: z.string().trim().optional(),
    address: z.string().trim().max(300).optional(),
    note: z.string().trim().max(500).optional(),
    scheduledFor: z.string().datetime().nullable().optional(),
    paymentMethod: paymentMethodSchema,
    voucherCode: z.string().trim().max(40).optional(),
    locale: localeSchema.default('vi'),
    items: z.array(orderItemInputSchema).min(1).max(50),
  })
  .superRefine((data, ctx) => {
    if (data.type === 'DINE_IN') {
      if (!data.tableQrToken) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['tableQrToken'],
          message: 'TABLE_QR_REQUIRED',
        });
      }
      if (data.phone && data.phone.trim() !== '') {
        const res = vnPhoneSchema.safeParse(data.phone);
        if (!res.success) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['phone'],
            message: 'INVALID_VN_PHONE',
          });
        }
      }
      return;
    }

    if (!data.customerName || data.customerName.trim().length < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customerName'],
        message: 'CUSTOMER_NAME_REQUIRED',
      });
    }

    if (!data.phone || !vnPhoneSchema.safeParse(data.phone).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['phone'],
        message: 'INVALID_VN_PHONE',
      });
    }

    if (data.type === 'DELIVERY' && (!data.address || data.address.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['address'],
        message: 'ADDRESS_REQUIRED',
      });
    }
  });

export const mockPaymentSchema = z.object({
  method: z.enum(['MOCK_CARD', 'MOCK_EWALLET']),
  cardNumber: z.string().optional(),
  cardHolder: z.string().trim().max(100).optional(),
  expiry: z.string().trim().max(10).optional(),
  cvc: z.string().trim().max(4).optional(),
});

export const createReservationSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'INVALID_DATE'),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'INVALID_TIME'),
  partySize: z.number().int().min(1).max(12),
  name: z.string().trim().min(1).max(100),
  phone: vnPhoneSchema,
  email: z.string().trim().email().optional().or(z.literal('')).transform((v) => (v === '' ? undefined : v)),
  preferredArea: z.string().trim().max(80).optional(),
  note: z.string().trim().max(400).optional(),
});

export const voucherDiscountTypeSchema = z.enum(['PERCENT', 'FIXED']);

export const validateVoucherSchema = z.object({
  code: z.string().trim().min(1).max(40),
  subtotal: z.number().int().min(0),
});

export const createVoucherSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Za-z0-9_-]+$/, 'INVALID_VOUCHER_CODE'),
  description: z.string().trim().max(200).default(''),
  discountType: voucherDiscountTypeSchema,
  discountValue: z.number().int().min(1).max(10000000),
  minSubtotal: z.number().int().min(0).max(50000000).default(0),
  maxDiscount: z.number().int().min(1000).max(10000000).nullable().optional(),
  maxUses: z.number().int().min(1).max(1000000).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().default(true),
});

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(2).max(500),
});

export const updateOrderStatusSchema = z.object({
  status: orderStatusSchema,
});

export const dayHoursSchema = z.object({
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
  closed: z.boolean().default(false),
});

export const shopSettingsSchema = z.object({
  shopName: z.string().trim().min(1).max(120),
  address: z.string().trim().min(1).max(300),
  phone: z.string().trim().min(6).max(30),
  openingHours: z.object({
    mon: dayHoursSchema,
    tue: dayHoursSchema,
    wed: dayHoursSchema,
    thu: dayHoursSchema,
    fri: dayHoursSchema,
    sat: dayHoursSchema,
    sun: dayHoursSchema,
  }),
  deliveryFee: z.number().int().min(0).max(500000),
  freeDeliveryThreshold: z.number().int().min(0).max(10000000),
  forceOpen: z.boolean(),
});

export type ShopSettings = z.infer<typeof shopSettingsSchema>;
export type DayHours = z.infer<typeof dayHoursSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type CreateReservationInput = z.infer<typeof createReservationSchema>;
export type MockPaymentInput = z.infer<typeof mockPaymentSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
