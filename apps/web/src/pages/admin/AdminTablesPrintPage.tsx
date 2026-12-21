import { Link } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api';
import type { AdminTableDto } from './AdminTablesPage';
import { Button, Skeleton } from '@/components/ui/EditorialPrimitives';
import { buttonClasses } from '@/components/ui/buttonClasses';

/**
 * Dedicated A4 Print Sheet for Table QR Codes (@media print).
 */
export function AdminTablesPrintPage() {
  const { t } = useTranslation('admin');
  const { data, isLoading } = useQuery({
    queryKey: ['admin-tables'],
    queryFn: () => apiFetch<{ tables: AdminTableDto[] }>('/api/admin/tables'),
  });

  const tables = (data?.tables ?? []).filter((tbl) => tbl.isActive);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4 no-print">
        <div className="flex items-center gap-3">
          <Link to="/admin/tables" className={buttonClasses('ghost', 'sm')}>
            <ArrowLeft size={14} strokeWidth={1.25} />
            <span>{t('tables.title')}</span>
          </Link>
          <h1 className="font-display text-2xl text-ink">{t('tables.printAllQr')}</h1>
        </div>
        <Button variant="primary" size="sm" onClick={() => window.print()}>
          <Printer size={14} strokeWidth={1.25} />
          <span>Print A4 Sheet</span>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-64" />
          ))}
        </div>
      ) : (
        /* A4 printable grid: 3 columns on A4 */
        <div className="grid grid-cols-2 md:grid-cols-3 print:grid-cols-3 gap-4 print:gap-3">
          {tables.map((tbl) => (
            <div
              key={tbl.id}
              className="border border-ink/30 bg-surface p-5 text-center break-inside-avoid flex flex-col items-center justify-between"
            >
              <div className="w-full flex items-center justify-between border-b border-line pb-2 mb-3">
                <span className="font-display text-base text-ink">Komorebi Coffee</span>
                <span aria-hidden="true" className="font-display text-xs text-ink-muted">
                  木漏れ日
                </span>
              </div>

              <img
                src={tbl.qrDataUrl ?? `/api/admin/tables/${tbl.id}/qr.png`}
                alt={`QR ${tbl.code}`}
                className="w-40 h-40 object-contain my-1"
              />

              <div className="w-full border-t border-line pt-2.5 mt-3">
                <p className="font-display text-2xl text-ink">{tbl.name}</p>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted mt-0.5">
                  {tbl.code} {tbl.area ? `· ${tbl.area}` : ''} · SCAN TO ORDER
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
