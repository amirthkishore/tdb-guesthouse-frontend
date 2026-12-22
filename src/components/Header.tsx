import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18nContext';

interface HeaderProps {
  children?: ReactNode;
}

export function Header({ children }: HeaderProps) {
  const { t } = useI18n();

  return (
    <header className="border-b border-sandal-200 bg-white shadow-sm">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-maroon-700 text-amber-100"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 3c1.6 2 2.5 3.6 2.5 5a2.5 2.5 0 0 1-5 0c0-1.4.9-3 2.5-5Z" />
              <path d="M4 13h16l-2 4H6l-2-4Z" />
              <path d="M9 17v3h6v-3" />
              <path d="M7 20h10" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-maroon-700">
              {t.boardName}
            </p>
            <h1 className="text-lg font-bold leading-tight text-stone-900 sm:text-xl">
              {t.appTitle}
            </h1>
          </div>
        </div>
        {children ? <div className="flex items-center gap-2">{children}</div> : null}
      </div>
    </header>
  );
}
