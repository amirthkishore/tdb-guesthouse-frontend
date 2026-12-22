import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';

interface HeaderProps {
  children?: ReactNode;
}

export function Header({ children }: HeaderProps) {
  const { t } = useI18n();

  return (
    <header className="border-b border-surface-200 bg-white shadow-sm">
      <div
        aria-hidden="true"
        className="h-1.5 w-full bg-gradient-to-r from-brand-900 via-brand-600 to-brand-900"
      />
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <Link to="/" className="flex items-center gap-3 rounded-xl py-0.5 pr-2">
          <img
            src="/tdb-logo.png"
            alt=""
            width={56}
            height={56}
            className="h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14"
          />
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
              {t.boardName}
            </p>
            <h1 className="text-lg font-bold leading-tight text-slate-900 sm:text-xl">
              {t.appTitle}
            </h1>
          </div>
        </Link>
        {children ? <div className="flex items-center gap-2">{children}</div> : null}
      </div>
    </header>
  );
}
