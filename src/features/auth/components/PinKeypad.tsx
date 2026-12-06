import { Delete } from 'lucide-react';

interface PinKeypadProps {
  disabled: boolean;
  onDigit: (digit: string) => void;
  onClear: () => void;
  onBackspace: () => void;
}

const KEY_CLASS =
  'relative h-14 w-full rounded-xl font-mono-num text-xl font-semibold text-slate-900 dark:text-slate-100 ' +
  'bg-white/70 dark:bg-slate-800/70 border border-white/30 dark:border-slate-700/50 ' +
  'shadow-sm shadow-black/5 dark:shadow-black/20 ' +
  'hover:shadow-lg hover:shadow-blue-500/20 hover:border-blue-500/30 ' +
  'active:shadow-none transition-[color,background-color,border-color,box-shadow] duration-150 ' +
  'disabled:opacity-40 disabled:cursor-not-allowed ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900';

const ACTION_CLASS =
  'relative h-14 w-full rounded-xl text-sm font-medium text-slate-600 dark:text-slate-400 ' +
  'bg-white/70 dark:bg-slate-800/70 border border-white/30 dark:border-slate-700/50 ' +
  'shadow-sm shadow-black/5 dark:shadow-black/20 transition-[color,background-color,border-color,box-shadow] duration-150 ' +
  'active:shadow-none disabled:opacity-40 disabled:cursor-not-allowed ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900';

export function PinDotsIndicator({ length }: { length: number }) {
  return (
    <div
      className="mt-6 flex justify-center gap-3"
      aria-label="Indicateur de code PIN"
      role="status"
      aria-live="polite"
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <span
          key={i}
          aria-hidden="true"
          className={`grid h-3.5 w-3.5 place-items-center rounded-full border-2 transition-colors duration-150 ${
            i < length
              ? 'border-blue-500 bg-blue-500'
              : 'border-slate-300 bg-transparent dark:border-slate-700 dark:bg-slate-800/50'
          }`}
        >
          {i < length && <span className="h-1 w-1 rounded-full bg-white/60" />}
        </span>
      ))}
    </div>
  );
}

export function PinKeypad({ disabled, onDigit, onClear, onBackspace }: PinKeypadProps) {
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      className="mt-6 relative"
      role="region"
      aria-label="Clavier numérique"
    >
      <div className="absolute inset-0 rounded-2xl bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl border border-white/20 dark:border-slate-800/50 shadow-2xl shadow-black/10 dark:shadow-black/30 p-4" />
      <div className="relative grid grid-cols-3 gap-3 p-4">
        {digits.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled}
            onClick={() => onDigit(digit)}
            className={KEY_CLASS}
          >
            <span className="relative z-10">{digit}</span>
          </button>
        ))}
        <button
          key="clear"
          type="button"
          disabled={disabled}
          onClick={onClear}
          className={`${ACTION_CLASS} hover:border-rose-500/30 hover:text-rose-600 hover:shadow-lg hover:shadow-rose-500/20 focus-visible:ring-rose-500 dark:hover:text-rose-400`}
        >
          <span className="relative z-10">Effacer</span>
        </button>
        <button key="0" type="button" disabled={disabled} onClick={() => onDigit('0')} className={KEY_CLASS}>
          <span className="relative z-10">0</span>
        </button>
        <button
          key="backspace"
          type="button"
          aria-label="Supprimer un chiffre"
          disabled={disabled}
          onClick={onBackspace}
          className={`${ACTION_CLASS} flex items-center justify-center text-slate-600 dark:text-slate-300 hover:border-amber-500/30 hover:text-amber-600 hover:shadow-lg hover:shadow-amber-500/20 focus-visible:ring-amber-500 dark:hover:text-amber-400`}
        >
          <span className="relative z-10 flex items-center justify-center">
            <Delete className="h-5 w-5" />
          </span>
        </button>
      </div>
    </div>
  );
}
