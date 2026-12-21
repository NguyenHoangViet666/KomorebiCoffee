import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { LeafShadowLineArt } from '@/components/ui/EditorialIllustrations';

export function NotFoundPage() {
  const { t } = useTranslation('common');

  return (
    <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-24 md:py-36">
      <div className="grid grid-cols-4 md:grid-cols-12 gap-10 items-center border border-line bg-surface p-8 md:p-16">
        <div className="col-span-4 md:col-span-7 space-y-6">
          <p className="font-mono text-caption uppercase tracking-[0.2em] text-accent">
            {t('notFound.code')}
          </p>
          <h1 className="font-display text-h1 md:text-display text-ink leading-[1.02]">
            {t('notFound.title')}
          </h1>
          <p className="text-body text-ink-muted max-w-lg">{t('notFound.desc')}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/" className={buttonClasses('primary', 'md')}>
              {t('actions.backHome')}
            </Link>
            <Link to="/menu" className={buttonClasses('secondary', 'md')}>
              {t('nav.menu')}
            </Link>
          </div>
        </div>

        <div className="col-span-4 md:col-span-5 flex flex-col items-center justify-center border-t md:border-t-0 md:border-l border-line pt-8 md:pt-0 md:pl-8 text-ink-muted">
          <LeafShadowLineArt className="w-40 h-40 text-accent/70" />
          <span aria-hidden="true" className="mt-4 font-display text-3xl tracking-[0.35em]">
            木漏れ日
          </span>
        </div>
      </div>
    </div>
  );
}
