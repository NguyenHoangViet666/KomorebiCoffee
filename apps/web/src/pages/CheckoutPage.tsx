import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import QRCode from 'qrcode';
import { AlertCircle, Banknote, CreditCard, QrCode, ShieldAlert, Ticket, UtensilsCrossed } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  DEMO_TEST_CARDS,
  formatVnd,
  normalizeLocale,
  vnPhoneSchema,
  type OrderType,
  type PaymentMethod,
} from '@komorebi/shared';
import {
  ApiError,
  apiFetch,
  fetchCurrentUser,
  fetchPublicSettings,
} from '@/lib/api';
import { selectCartSubtotal, useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { playOrderSuccessBell } from '@/lib/sound';
import { Badge, Button, EditorialIndex } from '@/components/ui/EditorialPrimitives';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { EmptyState } from '@/components/ui/EditorialIllustrations';

interface CreatedOrderResponse {
  id: string;
  code: string;
  trackingToken: string;
  order: {
    id: string;
    code: string;
    trackingToken: string;
    total: number;
    status: string;
    paymentStatus: string;
  };
}

function buildTodayQuarterSlots(openStr: string, closeStr: string): Array<{ value: string; label: string }> {
  const [oh, om] = openStr.split(':').map(Number);
  const [ch, cm] = closeStr.split(':').map(Number);
  const openMin = (oh ?? 7) * 60 + (om ?? 0);
  const closeMin = (ch ?? 22) * 60 + (cm ?? 0);

  const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const nowMin = vnNow.getUTCHours() * 60 + vnNow.getUTCMinutes();
  const startMin = Math.max(openMin, Math.ceil((nowMin + 20) / 15) * 15);

  const slots: Array<{ value: string; label: string }> = [];
  for (let m = startMin; m <= closeMin - 15; m += 15) {
    const h = Math.floor(m / 60);
    const min = m % 60;
    const label = `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    const iso = new Date(
      Date.UTC(
        vnNow.getUTCFullYear(),
        vnNow.getUTCMonth(),
        vnNow.getUTCDate(),
        h - 7,
        min,
        0,
      ),
    ).toISOString();
    slots.push({ value: iso, label });
  }
  return slots;
}

const checkoutFormSchema = z
  .object({
    type: z.enum(['PICKUP', 'DELIVERY', 'DINE_IN']),
    customerName: z.string().trim(),
    phone: z.string().trim(),
    address: z.string().trim(),
    note: z.string().trim().max(500),
    scheduledFor: z.string(),
    paymentMethod: z.enum(['MOCK_CARD', 'MOCK_EWALLET', 'CASH']),
    cardNumber: z.string(),
  })
  .superRefine((data, ctx) => {
    if (data.type !== 'DINE_IN') {
      if (data.customerName.length < 1) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['customerName'], message: 'NAME_REQUIRED' });
      }
      if (!vnPhoneSchema.safeParse(data.phone).success) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'PHONE_INVALID' });
      }
      if (data.type === 'DELIVERY' && data.address.length < 5) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['address'], message: 'ADDRESS_REQUIRED' });
      }
    } else if (data.phone.length > 0 && !vnPhoneSchema.safeParse(data.phone).success) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['phone'], message: 'PHONE_INVALID' });
    }

    if (data.paymentMethod === 'MOCK_CARD') {
      const digits = data.cardNumber.replace(/[\s-]/g, '');
      if (digits !== DEMO_TEST_CARDS.SUCCESS && digits !== DEMO_TEST_CARDS.FAIL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['cardNumber'],
          message: 'ONLY_TEST_CARDS',
        });
      }
    }
  });

type CheckoutFormValues = z.infer<typeof checkoutFormSchema>;

export function CheckoutPage() {
  const { t, i18n } = useTranslation(['checkout', 'cart', 'common']);
  const locale = normalizeLocale(i18n.resolvedLanguage ?? i18n.language);
  const navigate = useNavigate();

  const items = useCartStore((s) => s.items);
  const dineInTable = useCartStore((s) => s.dineInTable);
  const clearCart = useCartStore((s) => s.clearCart);
  const setDineInTable = useCartStore((s) => s.setDineInTable);
  const subtotal = useCartStore(selectCartSubtotal);
  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const pushToast = useUIStore((s) => s.pushToast);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pendingOrder, setPendingOrder] = useState<CreatedOrderResponse | null>(null);
  const [ewalletQrDataUrl, setEwalletQrDataUrl] = useState<string>('');
  const [ewalletVerifying, setEwalletVerifying] = useState(false);
  const [paymentFailed, setPaymentFailed] = useState(false);
  const [retryCardNumber, setRetryCardNumber] = useState('4242 4242 4242 4242');
  const [retrying, setRetrying] = useState(false);

  // Promo code / voucher state (validated server-side via POST /api/vouchers/validate)
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    description: string;
    discountAmount: number;
  } | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [validatingVoucher, setValidatingVoucher] = useState(false);

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 60_000,
  });

  const { data: authData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    mode: 'onBlur',
    defaultValues: {
      type: dineInTable ? 'DINE_IN' : 'PICKUP',
      customerName: dineInTable ? dineInTable.name : '',
      phone: '',
      address: '',
      note: '',
      scheduledFor: 'ASAP',
      paymentMethod: 'MOCK_CARD',
      cardNumber: '4242 4242 4242 4242',
    },
  });

  // Pre-fill logged-in customer details
  useEffect(() => {
    const user = authData?.user;
    if (!user) return;
    if (!watch('customerName')) setValue('customerName', user.name);
    if (!watch('phone') && user.phone) setValue('phone', user.phone);
    if (!watch('address') && user.savedAddress) setValue('address', user.savedAddress);
  }, [authData, setValue, watch]);

  useEffect(() => {
    if (dineInTable) {
      setValue('type', 'DINE_IN');
    }
  }, [dineInTable, setValue]);

  const orderType = watch('type');
  const paymentMethod = watch('paymentMethod');

  const deliveryFee = useMemo(() => {
    if (orderType !== 'DELIVERY') return 0;
    const fee = settings?.deliveryFee ?? 15000;
    const threshold = settings?.freeDeliveryThreshold ?? 200000;
    return subtotal >= threshold ? 0 : fee;
  }, [orderType, settings, subtotal]);

  const discountAmount = appliedVoucher?.discountAmount ?? 0;
  const total = Math.max(0, subtotal - discountAmount) + deliveryFee;

  // Automatically re-validate or clear an applied voucher whenever cart subtotal changes
  useEffect(() => {
    const activeCode = appliedVoucher?.code;
    if (!activeCode || pendingOrder) return;
    if (subtotal <= 0) {
      setAppliedVoucher(null);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const res = await apiFetch<{
          valid: boolean;
          voucher: { code: string; description: string };
          discountAmount: number;
        }>('/api/vouchers/validate', {
          method: 'POST',
          body: JSON.stringify({ code: activeCode, subtotal }),
        });
        if (cancelled) return;
        setAppliedVoucher((prev) =>
          prev && prev.code === activeCode && prev.discountAmount === res.discountAmount
            ? prev
            : {
                code: res.voucher.code,
                description: res.voucher.description,
                discountAmount: res.discountAmount,
              },
        );
        setVoucherError(null);
      } catch (err) {
        if (cancelled) return;
        setAppliedVoucher(null);
        setVoucherError(
          err instanceof ApiError
            ? err.message
            : t('checkout:voucher.removedBySubtotal', { code: activeCode }),
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [subtotal, appliedVoucher?.code, pendingOrder, t]);

  const applyVoucherCode = async (rawCode?: string) => {
    const code = (rawCode ?? voucherInput).trim().toUpperCase();
    if (!code) return;
    setVoucherInput(code);
    setVoucherError(null);
    setValidatingVoucher(true);
    try {
      const res = await apiFetch<{
        valid: boolean;
        voucher: { code: string; description: string };
        discountAmount: number;
      }>('/api/vouchers/validate', {
        method: 'POST',
        body: JSON.stringify({ code, subtotal }),
      });
      setAppliedVoucher({
        code: res.voucher.code,
        description: res.voucher.description,
        discountAmount: res.discountAmount,
      });
      pushToast({
        message: t('checkout:voucher.applied', { code: res.voucher.code }),
        variant: 'success',
      });
    } catch (err) {
      setAppliedVoucher(null);
      setVoucherError(err instanceof ApiError ? err.message : t('common:errors.genericDesc'));
    } finally {
      setValidatingVoucher(false);
    }
  };

  const scheduleSlots = useMemo(
    () =>
      buildTodayQuarterSlots(
        settings?.openingHours.mon.open ?? '07:00',
        settings?.openingHours.mon.close ?? '22:00',
      ),
    [settings],
  );

  const isClosed = settings ? !settings.isOpen : false;

  const onSubmit = async (values: CheckoutFormValues) => {
    setSubmitError(null);
    setPaymentFailed(false);

    try {
      const created = await apiFetch<CreatedOrderResponse>('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          type: values.type,
          tableQrToken: values.type === 'DINE_IN' ? dineInTable?.qrToken : undefined,
          customerName: values.customerName || undefined,
          phone: values.phone || undefined,
          address: values.type === 'DELIVERY' ? values.address : undefined,
          note: values.note || undefined,
          scheduledFor: values.scheduledFor === 'ASAP' ? null : values.scheduledFor,
          paymentMethod: values.paymentMethod,
          voucherCode: appliedVoucher?.code,
          locale,
          items: items.map((i) => ({
            menuItemId: i.menuItemId,
            quantity: i.quantity,
            selectedOptionIds: i.selectedOptions.map((o) => o.optionId),
            note: i.note || undefined,
          })),
        }),
      });

      if (values.paymentMethod === 'CASH') {
        clearCart();
        playOrderSuccessBell(soundEnabled);
        navigate(`/orders/track/${created.trackingToken}`);
        return;
      }

      if (values.paymentMethod === 'MOCK_EWALLET') {
        const qrString = `KOMOREBI-DEMO-${created.code}`;
        const url = await QRCode.toDataURL(qrString, {
          width: 240,
          margin: 2,
          color: { dark: '#1C1C1A', light: '#FAFAF7' },
        });
        setEwalletQrDataUrl(url);
        setPendingOrder(created);
        clearCart();
        return;
      }

      // MOCK_CARD
      try {
        await apiFetch(`/api/payments/${created.id}/mock`, {
          method: 'POST',
          body: JSON.stringify({
            method: 'MOCK_CARD',
            cardNumber: values.cardNumber,
          }),
        });
        clearCart();
        playOrderSuccessBell(soundEnabled);
        navigate(`/orders/track/${created.trackingToken}`);
      } catch (payErr) {
        if (payErr instanceof ApiError && payErr.code === 'PAYMENT_FAILED') {
          setPendingOrder(created);
          setPaymentFailed(true);
          clearCart();
        } else {
          throw payErr;
        }
      }
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : t('common:errors.genericDesc');
      setSubmitError(msg);
      pushToast({ message: msg, variant: 'error' });
    }
  };

  const handleConfirmEwallet = async () => {
    if (!pendingOrder) return;
    setEwalletVerifying(true);
    try {
      // Simulate 2s verification delay per spec 5.5
      await new Promise((r) => setTimeout(r, 2000));
      await apiFetch(`/api/payments/${pendingOrder.id}/mock`, {
        method: 'POST',
        body: JSON.stringify({ method: 'MOCK_EWALLET' }),
      });
      playOrderSuccessBell(soundEnabled);
      navigate(`/orders/track/${pendingOrder.trackingToken}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common:errors.genericDesc');
      pushToast({ message: msg, variant: 'error' });
    } finally {
      setEwalletVerifying(false);
    }
  };

  const handleRetryCard = async () => {
    if (!pendingOrder) return;
    setRetrying(true);
    setSubmitError(null);
    try {
      await apiFetch(`/api/payments/${pendingOrder.id}/mock`, {
        method: 'POST',
        body: JSON.stringify({ method: 'MOCK_CARD', cardNumber: retryCardNumber }),
      });
      playOrderSuccessBell(soundEnabled);
      navigate(`/orders/track/${pendingOrder.trackingToken}`);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common:errors.genericDesc');
      setSubmitError(msg);
    } finally {
      setRetrying(false);
    }
  };

  // Post-order E-Wallet QR screen OR Failed Card Retry screen
  if (pendingOrder) {
    return (
      <div className="max-w-xl mx-auto px-5 md:px-10 py-14 space-y-8">
        <EditorialIndex label={t('checkout:payment.title')} />
        <Badge tone="accent">{t('checkout:payment.demoBadge')}</Badge>

        {paymentFailed ? (
          <div className="border border-danger/40 bg-surface p-7 space-y-6">
            <div className="flex items-start gap-3 text-danger">
              <AlertCircle size={20} strokeWidth={1.25} className="mt-1 shrink-0" />
              <div>
                <h1 className="font-display text-2xl text-ink">
                  {t('checkout:payment.failedTitle')}
                </h1>
                <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
                  {t('checkout:payment.failedDesc')}
                </p>
                <p className="mt-2 font-mono text-xs text-ink">
                  {pendingOrder.code} · {formatVnd(pendingOrder.order.total, locale)}
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-line pt-5">
              <label
                htmlFor="retry-card"
                className="block font-mono text-caption uppercase tracking-[0.18em] text-ink-muted"
              >
                {t('checkout:payment.cardNumber')}
              </label>
              <input
                id="retry-card"
                type="text"
                value={retryCardNumber}
                onChange={(e) => setRetryCardNumber(e.target.value)}
                className="w-full px-3.5 py-3 bg-paper border border-line font-mono text-sm"
              />
              <p className="font-mono text-[11px] text-ink-muted">
                {t('checkout:payment.cardHint')}
              </p>
              {submitError && <p className="font-mono text-xs text-danger">{submitError}</p>}
            </div>

            <div className="flex flex-wrap gap-3">
              <Button variant="primary" loading={retrying} onClick={() => void handleRetryCard()}>
                {t('checkout:payment.retryPayment')}
              </Button>
              <Link
                to={`/orders/track/${pendingOrder.trackingToken}`}
                className={buttonClasses('ghost', 'md')}
              >
                {t('checkout:tracking.eyebrow')}
              </Link>
            </div>
          </div>
        ) : (
          <div className="border border-line bg-surface p-7 space-y-6 text-center">
            <h1 className="font-display text-3xl text-ink">{t('checkout:payment.MOCK_EWALLET')}</h1>
            <p className="text-sm text-ink-muted">{t('checkout:payment.ewalletInstruction')}</p>
            <div className="inline-block p-4 border border-line bg-paper">
              {ewalletQrDataUrl && (
                <img
                  src={ewalletQrDataUrl}
                  alt={`KOMOREBI-DEMO-${pendingOrder.code}`}
                  className="w-56 h-56 mx-auto"
                />
              )}
              <p className="mt-3 font-mono text-xs text-ink">
                KOMOREBI-DEMO-{pendingOrder.code}
              </p>
              <p className="mt-1 font-mono text-base text-accent tabular-nums">
                {formatVnd(pendingOrder.order.total, locale)}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                variant="primary"
                loading={ewalletVerifying}
                onClick={() => void handleConfirmEwallet()}
              >
                {ewalletVerifying
                  ? t('checkout:payment.verifying')
                  : t('checkout:payment.iHavePaid')}
              </Button>
              <Link
                to={`/orders/track/${pendingOrder.trackingToken}`}
                className={buttonClasses('ghost', 'md')}
              >
                {t('checkout:tracking.eyebrow')}
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-5 md:px-10 py-16">
        <EmptyState
          title={t('cart:emptyTitle')}
          description={t('cart:emptyDesc')}
          action={
            <Button variant="primary" onClick={() => navigate('/menu')}>
              {t('cart:browseMenu')}
            </Button>
          }
        />
      </div>
    );
  }

  const fieldError = (code?: string) => {
    if (code === 'NAME_REQUIRED') return t('checkout:validation.nameRequired');
    if (code === 'PHONE_INVALID') return t('checkout:validation.phoneInvalid');
    if (code === 'ADDRESS_REQUIRED') return t('checkout:validation.addressRequired');
    if (code === 'ONLY_TEST_CARDS') return t('checkout:payment.onlyTestCards');
    return code;
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-12 md:py-16">
      <EditorialIndex label={t('checkout:eyebrow')} />
      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-line">
        <h1 className="font-display text-h1 md:text-display text-ink">{t('checkout:title')}</h1>
        <Badge tone="accent">{t('checkout:payment.demoBadge')}</Badge>
      </div>

      {isClosed && (
        <div
          role="alert"
          className="mt-6 p-4 border border-danger/40 bg-danger/5 flex items-start gap-3 text-sm text-danger"
        >
          <ShieldAlert size={18} strokeWidth={1.25} className="mt-0.5 shrink-0" />
          <p>{t('checkout:shopClosedBanner')}</p>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
      >
        {/* Left 7 cols: Form */}
        <div className="lg:col-span-7 space-y-10">
          {/* Order Type */}
          <section className="space-y-4">
            <h2 className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
              01 · {t('checkout:orderType.label')}
            </h2>

            {dineInTable ? (
              <div className="p-4 border border-accent bg-accent-soft flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <UtensilsCrossed size={18} strokeWidth={1.25} className="text-accent" />
                  <div>
                    <p className="font-display text-lg text-ink">
                      {t('checkout:orderType.DINE_IN')} — {dineInTable.name}
                    </p>
                    {dineInTable.area && (
                      <p className="font-mono text-xs text-ink-muted">{dineInTable.area}</p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDineInTable(null);
                    setValue('type', 'PICKUP');
                  }}
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-muted underline"
                >
                  {t('common:actions.cancel')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {(['PICKUP', 'DELIVERY'] as OrderType[]).map((mode) => {
                  const active = orderType === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setValue('type', mode, { shouldValidate: true })}
                      aria-pressed={active}
                      className={`px-4 py-3.5 min-h-[48px] border text-left transition-colors ${
                        active
                          ? 'border-accent bg-accent-soft text-ink'
                          : 'border-line bg-surface text-ink-muted hover:border-ink'
                      }`}
                    >
                      <span className="block font-display text-lg text-ink">
                        {t(`checkout:orderType.${mode}`)}
                      </span>
                      <span className="block font-mono text-[11px] uppercase tracking-[0.14em] mt-0.5">
                        {mode === 'DELIVERY'
                          ? subtotal >= (settings?.freeDeliveryThreshold ?? 200000)
                            ? t('checkout:summary.free')
                            : formatVnd(settings?.deliveryFee ?? 15000, locale)
                          : t('checkout:summary.free')}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Customer Details */}
          <section className="space-y-4">
            <h2 className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
              02 · {t('checkout:fields.name')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="checkout-name" className="block font-mono text-xs text-ink-muted mb-1.5">
                  {t('checkout:fields.name')}
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  {...register('customerName')}
                  className="w-full px-3.5 py-3 bg-surface border border-line text-sm text-ink focus:border-accent focus:outline-none"
                />
                {errors.customerName && (
                  <p role="alert" className="mt-1 font-mono text-xs text-danger">
                    {fieldError(errors.customerName.message)}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block font-mono text-xs text-ink-muted mb-1.5">
                  {orderType === 'DINE_IN'
                    ? t('checkout:fields.phoneOptional')
                    : t('checkout:fields.phone')}
                </label>
                <input
                  id="checkout-phone"
                  type="tel"
                  placeholder="0912 345 678"
                  {...register('phone')}
                  className="w-full px-3.5 py-3 bg-surface border border-line text-sm text-ink focus:border-accent focus:outline-none"
                />
                {errors.phone && (
                  <p role="alert" className="mt-1 font-mono text-xs text-danger">
                    {fieldError(errors.phone.message)}
                  </p>
                )}
              </div>
            </div>

            {orderType === 'DELIVERY' && (
              <div>
                <label htmlFor="checkout-address" className="block font-mono text-xs text-ink-muted mb-1.5">
                  {t('checkout:fields.address')}
                </label>
                <input
                  id="checkout-address"
                  type="text"
                  {...register('address')}
                  className="w-full px-3.5 py-3 bg-surface border border-line text-sm text-ink focus:border-accent focus:outline-none"
                />
                {errors.address && (
                  <p role="alert" className="mt-1 font-mono text-xs text-danger">
                    {fieldError(errors.address.message)}
                  </p>
                )}
              </div>
            )}

            {orderType !== 'DINE_IN' && (
              <div>
                <label htmlFor="checkout-schedule" className="block font-mono text-xs text-ink-muted mb-1.5">
                  {t('checkout:fields.schedule')}
                </label>
                <select
                  id="checkout-schedule"
                  {...register('scheduledFor')}
                  className="w-full px-3.5 py-3 bg-surface border border-line text-sm text-ink focus:border-accent focus:outline-none"
                >
                  <option value="ASAP">{t('checkout:fields.asap')}</option>
                  {scheduleSlots.map((slot) => (
                    <option key={slot.value} value={slot.value}>
                      {slot.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label htmlFor="checkout-note" className="block font-mono text-xs text-ink-muted mb-1.5">
                {t('checkout:fields.note')}
              </label>
              <textarea
                id="checkout-note"
                rows={2}
                {...register('note')}
                className="w-full px-3.5 py-2.5 bg-surface border border-line text-sm text-ink focus:border-accent focus:outline-none"
              />
            </div>
          </section>

          {/* Demo Payment Method */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-mono text-caption uppercase tracking-[0.2em] text-ink-muted">
                03 · {t('checkout:payment.title')}
              </h2>
              <span className="font-mono text-[11px] text-accent">
                {t('checkout:payment.demoBadge')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  { id: 'MOCK_CARD', icon: CreditCard },
                  { id: 'MOCK_EWALLET', icon: QrCode },
                  { id: 'CASH', icon: Banknote },
                ] as Array<{ id: PaymentMethod; icon: typeof CreditCard }>
              ).map(({ id, icon: Icon }) => {
                const active = paymentMethod === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setValue('paymentMethod', id, { shouldValidate: true })}
                    aria-pressed={active}
                    className={`p-4 border text-left space-y-2 transition-colors ${
                      active
                        ? 'border-accent bg-accent-soft text-ink'
                        : 'border-line bg-surface text-ink-muted hover:border-ink'
                    }`}
                  >
                    <Icon size={18} strokeWidth={1.25} className={active ? 'text-accent' : ''} />
                    <span className="block text-sm text-ink">{t(`checkout:payment.${id}`)}</span>
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'MOCK_CARD' && (
              <div className="p-5 border border-line bg-surface space-y-3">
                <label htmlFor="checkout-card" className="block font-mono text-xs text-ink-muted">
                  {t('checkout:payment.cardNumber')}
                </label>
                <input
                  id="checkout-card"
                  type="text"
                  inputMode="numeric"
                  {...register('cardNumber')}
                  className="w-full px-3.5 py-3 bg-paper border border-line font-mono text-sm tracking-[0.12em]"
                />
                {errors.cardNumber && (
                  <p role="alert" className="font-mono text-xs text-danger">
                    {fieldError(errors.cardNumber.message)}
                  </p>
                )}
                <p className="font-mono text-[11px] text-ink-muted">
                  {t('checkout:payment.cardHint')}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setValue('cardNumber', '4242 4242 4242 4242', { shouldValidate: true })
                    }
                    className="px-2.5 py-1 border border-line text-[11px] font-mono hover:border-accent"
                  >
                    4242 ··· 4242 (OK)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setValue('cardNumber', '4000 0000 0000 0002', { shouldValidate: true })
                    }
                    className="px-2.5 py-1 border border-line text-[11px] font-mono hover:border-danger"
                  >
                    4000 ··· 0002 (Fail)
                  </button>
                </div>
              </div>
            )}
          </section>

          {submitError && (
            <p role="alert" className="p-3 border border-danger/40 bg-danger/5 font-mono text-xs text-danger">
              {submitError}
            </p>
          )}
        </div>

        {/* Right 5 cols: Order Summary */}
        <aside className="lg:col-span-5 border border-line bg-surface p-6 md:p-7 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl text-ink border-b border-line pb-3">
            {t('checkout:summary.title')}
          </h2>

          <ul className="divide-y divide-line max-h-72 overflow-y-auto">
            {items.map((item) => (
              <li key={item.lineKey} className="py-3 flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="text-ink">
                    <span className="font-mono text-xs text-accent mr-1.5">{item.quantity}×</span>
                    {item.name}
                  </p>
                  {item.selectedOptions.length > 0 && (
                    <p className="text-xs text-ink-muted truncate">
                      {item.selectedOptions.map((o) => o.optionName).join(', ')}
                    </p>
                  )}
                </div>
                <span className="font-mono text-xs text-ink tabular-nums shrink-0">
                  {formatVnd(item.unitPrice * item.quantity, locale)}
                </span>
              </li>
            ))}
          </ul>

          {/* Promo Code / Voucher Input */}
          <div className="border-t border-line pt-4 space-y-2.5">
            <label
              htmlFor="checkout-voucher-input"
              className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted"
            >
              <Ticket size={13} strokeWidth={1.25} className="text-accent" />
              <span>{t('checkout:voucher.label')}</span>
            </label>
            <div className="flex gap-2">
              <input
                id="checkout-voucher-input"
                type="text"
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                placeholder={t('checkout:voucher.placeholder')}
                className="flex-1 min-w-0 px-3 py-2 bg-paper border border-line font-mono text-xs uppercase focus:border-accent focus:outline-none"
              />
              {appliedVoucher ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setAppliedVoucher(null);
                    setVoucherInput('');
                    setVoucherError(null);
                  }}
                >
                  {t('checkout:voucher.remove')}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  loading={validatingVoucher}
                  onClick={() => void applyVoucherCode()}
                >
                  {t('checkout:voucher.apply')}
                </Button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['KOMOREBI10', 'CHAOQUAN'] as const).map((demoCode) => (
                <button
                  key={demoCode}
                  type="button"
                  onClick={() => void applyVoucherCode(demoCode)}
                  className="px-2 py-0.5 border border-line bg-paper hover:border-accent font-mono text-[10px] tracking-[0.12em] text-ink-muted hover:text-accent transition-colors"
                >
                  {demoCode}
                </button>
              ))}
            </div>
            {appliedVoucher && (
              <p className="font-mono text-[11px] text-accent">
                {t('checkout:voucher.applied', { code: appliedVoucher.code })}
                {appliedVoucher.description ? ` · ${appliedVoucher.description}` : ''}
              </p>
            )}
            {voucherError && (
              <p role="alert" className="font-mono text-[11px] text-danger">
                {voucherError}
              </p>
            )}
          </div>

          <div className="border-t border-line pt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-muted">{t('cart:subtotal')}</span>
              <span className="font-mono tabular-nums">{formatVnd(subtotal, locale)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-accent">
                <span>
                  {t('checkout:summary.discount')} ({appliedVoucher?.code})
                </span>
                <span className="font-mono tabular-nums">−{formatVnd(discountAmount, locale)}</span>
              </div>
            )}
            {orderType === 'DELIVERY' && (
              <div className="flex justify-between">
                <span className="text-ink-muted">{t('checkout:summary.deliveryFee')}</span>
                <span className="font-mono tabular-nums">
                  {deliveryFee === 0 ? t('checkout:summary.free') : formatVnd(deliveryFee, locale)}
                </span>
              </div>
            )}
            <div className="flex justify-between items-baseline border-t border-line pt-3">
              <span className="font-mono text-caption uppercase tracking-[0.18em] text-ink">
                {t('checkout:summary.total')}
              </span>
              <span className="font-display text-3xl text-ink tabular-nums">
                {formatVnd(total, locale)}
              </span>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={isSubmitting}
            disabled={isClosed}
            className="w-full"
          >
            {t('checkout:submit')}
          </Button>
        </aside>
      </form>
    </div>
  );
}
