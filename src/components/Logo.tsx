import { cn } from '@/lib/utils';

/**
 * FastCIN mark: a crimson seal carrying the template's dot-matrix language,
 * resolved into a check mark. The same geometry ships as /favicon.svg.
 */
const PITCH = 3.36;
const X0 = 5.9;
const Y0 = 9.0;
const DOT_RADIUS = 1.32;
const TICK_CELLS: ReadonlyArray<readonly [col: number, row: number]> = [
  [6, 0],
  [5, 1],
  [0, 2],
  [4, 2],
  [1, 3],
  [3, 3],
  [2, 4],
];

interface LogoMarkProps {
  className?: string;
  /** Accessible name. Pass `null` when the wordmark beside it already names the brand. */
  label?: string | null;
  /** Crimson gone slightly lighter so it holds on dark card surfaces. */
  tone?: 'default' | 'light';
}

export function LogoMark({ className, label = 'FastCIN', tone = 'default' }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn('block shrink-0', className)}
      role={label ? 'img' : undefined}
      aria-label={label ?? undefined}
      aria-hidden={label ? undefined : true}
    >
      <rect width="32" height="32" rx="9" fill={tone === 'light' ? '#b83653' : '#a62b47'} />
      <g fill={tone === 'light' ? '#fbf8f2' : '#f7f4ee'}>
        {TICK_CELLS.map(([col, row]) => (
          <circle
            key={`${col}-${row}`}
            cx={X0 + col * PITCH}
            cy={Y0 + row * PITCH}
            r={DOT_RADIUS}
          />
        ))}
      </g>
    </svg>
  );
}

interface LogoProps {
  className?: string;
  markClassName?: string;
  wordClassName?: string;
  tone?: 'default' | 'light';
  label?: string | null;
}

/** Mark + FastCIN wordmark. "CIN" carries the crimson of the hero's dot word. */
export function Logo({
  className,
  markClassName,
  wordClassName,
  tone = 'default',
  label = null,
}: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className={cn('size-[30px]', markClassName)} label={label} tone={tone} />
      <span
        className={cn(
          'text-[19px] leading-none font-semibold tracking-[-0.035em] whitespace-nowrap',
          tone === 'light' ? 'text-[#f7f4ee]' : 'text-ink',
          wordClassName,
        )}
        aria-hidden={label === null ? true : undefined}
      >
        <span className={tone === 'light' ? 'font-medium text-[#f7f4ee]' : 'font-medium'}>Fast</span>
        <span className={tone === 'light' ? 'text-[#f3a3b5]' : 'text-crimson'}>CIN</span>
      </span>
    </span>
  );
}
