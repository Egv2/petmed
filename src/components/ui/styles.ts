import { cx } from './cx';

export const cardClass = 'bg-surface border border-line rounded-2xl p-4 sm:p-5';

export const fieldBaseClass =
  'text-sm text-ink bg-field border border-line rounded-xl placeholder:text-ink-faint hover:border-line-strong focus:outline-none focus:border-accent focus:bg-surface focus:ring-2 focus:ring-accent/15 transition-colors duration-150';

export const fieldClass = cx('w-full px-3 py-2', fieldBaseClass);

export const primaryButtonClass =
  'press px-4 py-2 text-sm font-semibold rounded-xl bg-accent text-on-accent hover:bg-accent-strong disabled:opacity-40';

export const secondaryButtonClass =
  'press px-3 py-2 text-xs font-semibold rounded-xl border border-line-strong bg-surface text-ink hover:bg-accent-soft disabled:opacity-40';

export const dangerSolidButtonClass =
  'press px-4 py-2 text-sm font-semibold rounded-xl bg-danger text-on-accent hover:bg-danger/90';

const toolbarButtonBase =
  'press inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold disabled:opacity-40';

export const toolbarButtonClass = `${toolbarButtonBase} border-line-strong bg-surface text-ink hover:bg-accent-soft`;

export const toolbarDangerButtonClass = `${toolbarButtonBase} border-danger/25 bg-danger/5 text-danger hover:bg-danger/10`;

export const toolbarPrimaryButtonClass = `${toolbarButtonBase} gap-2 border-transparent bg-accent px-4 text-sm text-on-accent hover:bg-accent-strong`;

export const toolbarCollapsibleClass = 'w-9 @4xl:w-auto @4xl:px-3';

export function toolbarToggleClass(active: boolean): string {
  return cx(
    toolbarButtonBase,
    'px-3',
    active
      ? 'border-accent bg-accent text-on-accent'
      : 'border-line-strong bg-surface text-ink hover:bg-accent-soft',
  );
}

export function choiceButtonClass(active: boolean): string {
  return cx(
    'press px-3 py-2 text-xs font-semibold rounded-xl border',
    active
      ? 'border-accent bg-accent text-on-accent'
      : 'border-line bg-surface text-ink-soft hover:border-line-strong hover:bg-field',
  );
}

export const labelClass = 'block text-xs font-semibold text-ink-soft mb-1';
