import { cx } from './cx';

export const cardClass = 'bg-surface border border-line rounded-2xl p-4 sm:p-5';

export const fieldBaseClass =
  'text-sm text-ink bg-field border border-line rounded-xl placeholder:text-ink-faint hover:border-line-strong focus:outline-none focus:border-ink focus:bg-surface focus:ring-2 focus:ring-ink/10 transition-colors duration-150';

export const fieldClass = cx('w-full px-3 py-2', fieldBaseClass);

export const primaryButtonClass =
  'press px-4 py-2 text-sm font-semibold rounded-xl bg-ink text-white hover:bg-ink/85 disabled:opacity-40';

export const secondaryButtonClass =
  'press px-3 py-2 text-xs font-semibold rounded-xl border border-line-strong bg-surface text-ink hover:bg-field disabled:opacity-40';

export function choiceButtonClass(active: boolean): string {
  return cx(
    'press px-3 py-2 text-xs font-semibold rounded-xl border',
    active
      ? 'border-ink bg-ink text-white'
      : 'border-line bg-surface text-ink-soft hover:border-line-strong hover:bg-field',
  );
}

export const labelClass = 'block text-xs font-semibold text-ink-soft mb-1';
