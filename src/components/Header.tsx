import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { TempleLampIcon } from './ui/Icons';

interface HeaderProps {
  children?: ReactNode;
}

export function Header({ children }: HeaderProps) {
  const { t } = useI18n();

  return (
    <header className="border-b border-sandal-200 bg-white shadow-sm">
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-maroon-800 via-amber-600 to-maroon-800"
      />
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link to="/" className="flex items-center gap-3 rounded-lg">
          <div
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-maroon-700 text-amber-100 shadow-sm"
          >
            <TempleLampIcon className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-maroon-700">
              {t.boardName}
            </p>
            <h1 className="text-lg font-bold leading-tight text-stone-900 sm:text-xl">
              {t.appTitle}
            </h1>
          </div>
        </Link>
        {children ? <div className="flex items-center gap-2">{children}</div> : null}
      </div>
    </header>
  );
}
