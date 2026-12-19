import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { vnPhoneSchema } from '@komorebi/shared';
import { ApiError, apiFetch, fetchCurrentUser } from '@/lib/api';
import { playOrderSuccessBell } from '@/lib/sound';
import { useUIStore } from '@/stores/uiStore';
import { Button, EditorialIndex, Skeleton } from '@/components/ui/EditorialPrimitives';

interface AvailabilityResponse {
  date: string;
  partySize: number;
  slots: Array<{
    time: string;
    available: boolean;
    freeTables: number;
    canRequestPending: boolean;
  }>;
}

function getVnDateString(offsetDays = 0): string {
  const vn = new Date(Date.now() + (7 * 60 * 60 + offsetDays * 86400) * 1000);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, '0');
  const d = String(vn.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ReservationsPage() {
  const { t } = useTranslation(['reservation', 'checkout', 'common']);
  const navigate = useNavigate();
  const soundEnabled = useUIStore((s) => s.soundEnabled);
  const pushToast = useUIStore((s) => s.pushToast);

  const minDate = useMemo(() => getVnDateString(0), []);
  const maxDate = useMemo(() => getVnDateString(30), []);

  const [date, setDate] = useState(minDate);
  const [partySize, setPartySize] = useState(2);
  const [selectedTime, setSelectedTime] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data: authData } = useQuery({
    queryKey: ['auth-me'],
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
  });

  useEffect(() => {
    const u = authData?.user;
    if (!u) return;
    if (!name) setName(u.name);
    if (!phone && u.phone) setPhone(u.phone);
    if (!email) setEmail(u.email);
  }, [authData, name, phone, email]);

  const { data: avail, isLoading } = useQuery({
    queryKey: ['reservation-availability', date, partySize],
    queryFn: () =>
      apiFetch<AvailabilityResponse>(
        `/api/reservations/availability?date=${encodeURIComponent(date)}&partySize=${partySize}`,
      ),
  });

  // Reset selected slot when date/partySize changes and slot no longer present
  useEffect(() => {
    if (!avail) return;
    if (!avail.slots.some((s) => s.time === selectedTime)) {
      const firstAvail = avail.slots.find((s) => s.available) ?? avail.slots[0];
      setSelectedTime(firstAvail?.time ?? '');
    }
  }, [avail, selectedTime]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedTime) {
      setFormError(t('reservation:fields.noSlots'));
      return;
    }
    if (!name.trim()) {
      setFormError(t('checkout:validation.nameRequired'));
      return;
    }
    if (!vnPhoneSchema.safeParse(phone).success) {
      setFormError(t('checkout:validation.phoneInvalid'));
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        reservation: { code: string; cancelToken: string };
      }>('/api/reservations', {
        method: 'POST',
        body: JSON.stringify({
          date,
          time: selectedTime,
          partySize,
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      playOrderSuccessBell(soundEnabled);
      navigate(
        `/reservations/${res.reservation.code}?token=${encodeURIComponent(res.reservation.cancelToken)}`,
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : t('common:errors.genericDesc');
      setFormError(msg);
      pushToast({ message: msg, variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-5 md:px-10 py-12 md:py-16">
      <EditorialIndex label={t('reservation:eyebrow')} />

      <div className="mt-8 grid grid-cols-4 md:grid-cols-12 gap-10 items-start">
        {/* Left 5 cols: Editorial intro + ambient photo */}
        <div className="col-span-4 md:col-span-5 space-y-6">
          <h1 className="font-display text-h1 md:text-display text-ink leading-[1.02]">
            {t('reservation:title')}
          </h1>
          <p className="text-body text-ink-muted">{t('reservation:subtitle')}</p>

          <figure className="hidden md:block pt-4">
            <div className="aspect-[4/5] border border-line overflow-hidden bg-paper">
              <img
                src="/uploads/seed/editorial-space.webp"
                alt="Komorebi quiet seating space"
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
            <figcaption className="mt-2 font-mono text-[11px] uppercase tracking-[0.18em] text-ink-muted">
              Fig. — 90-minute table hold · Indoor, Balcony &amp; Slow Bar
            </figcaption>
          </figure>
        </div>

        {/* Right 7 cols: Reservation Form */}
        <form
          onSubmit={handleSubmit}
          className="col-span-4 md:col-span-7 border border-line bg-surface p-6 md:p-9 space-y-8"
        >
          {/* Step 1: Date & Party Size */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="rsv-date"
                className="flex items-center gap-1.5 font-mono text-caption uppercase tracking-[0.18em] text-ink-muted mb-2"
              >
                <Calendar size={14} strokeWidth={1.25} />
                <span>{t('reservation:fields.date')}</span>
              </label>
              <input
                id="rsv-date"
                type="date"
                min={minDate}
                max={maxDate}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-3 bg-paper border border-line font-mono text-sm focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="rsv-party"
                className="flex items-center gap-1.5 font-mono text-caption uppercase tracking-[0.18em] text-ink-muted mb-2"
              >
                <Users size={14} strokeWidth={1.25} />
                <span>{t('reservation:fields.partySize')}</span>
              </label>
              <select
                id="rsv-party"
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {t('reservation:fields.guestsUnit', { count: n })}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Step 2: Live 30-min Availability Slots */}
          <div className="space-y-3">
            <p className="flex items-center gap-1.5 font-mono text-caption uppercase tracking-[0.18em] text-ink-muted">
              <Clock size={14} strokeWidth={1.25} />
              <span>{t('reservation:fields.timeSlot')}</span>
            </p>

            {isLoading ? (
              <Skeleton className="h-28" />
            ) : !avail || avail.slots.length === 0 ? (
              <p className="p-4 border border-line bg-paper text-sm text-ink-muted">
                {t('reservation:fields.noSlots')}
              </p>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {avail.slots.map((slot) => {
                  const active = selectedTime === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      onClick={() => setSelectedTime(slot.time)}
                      aria-pressed={active}
                      className={`py-2.5 px-2 min-h-[44px] border font-mono text-xs tabular-nums transition-colors ${
                        active
                          ? 'border-accent bg-accent text-paper'
                          : slot.available
                            ? 'border-line bg-paper text-ink hover:border-ink'
                            : 'border-dashed border-line bg-paper/50 text-ink-muted hover:border-ink-muted'
                      }`}
                    >
                      <span>{slot.time}</span>
                      {!slot.available && (
                        <span className="block text-[9px] uppercase opacity-75">waitlist</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Step 3: Guest Details */}
          <div className="space-y-4 border-t border-line pt-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="rsv-name" className="block font-mono text-xs text-ink-muted mb-1.5">
                  {t('reservation:fields.name')} *
                </label>
                <input
                  id="rsv-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="rsv-phone" className="block font-mono text-xs text-ink-muted mb-1.5">
                  {t('reservation:fields.phone')} *
                </label>
                <input
                  id="rsv-phone"
                  type="tel"
                  required
                  placeholder="0912 345 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rsv-email" className="block font-mono text-xs text-ink-muted mb-1.5">
                {t('reservation:fields.email')}
              </label>
              <input
                id="rsv-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-3 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="rsv-note" className="block font-mono text-xs text-ink-muted mb-1.5">
                {t('reservation:fields.note')}
              </label>
              <textarea
                id="rsv-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-paper border border-line text-sm focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="font-mono text-xs text-danger">
              {formError}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" loading={submitting} className="w-full">
            {t('reservation:submit')}
          </Button>
        </form>
      </div>
    </div>
  );
}
