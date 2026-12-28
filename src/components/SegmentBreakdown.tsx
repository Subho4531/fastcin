import { cn } from '@/lib/utils';
import { SEGMENT_TONE_CLASSES, type DecodedSegment } from '@/utils/cinSegments';

interface SegmentBreakdownProps {
  segments: DecodedSegment[];
  /** Compact inline layout used inside empty-state preview. */
  compact?: boolean;
  className?: string;
}

/**
 * jwt.io-style color-coded segment breakdown.
 * Renders each slice as a tinted monospace chip with label and decoded meaning
 * underneath; invalid or warning slices shift to crimson/amber automatically.
 */
export function SegmentBreakdown({
  segments,
  compact = false,
  className,
}: SegmentBreakdownProps) {
  if (segments.length === 0) return null;

  return (
    <div
      className={cn(
        'flex flex-wrap items-start',
        compact ? 'gap-1.5' : 'gap-x-3 gap-y-3.5',
        className,
      )}
      role="list"
      aria-label="Identifier segments"
    >
      {segments.map((segment) => (
        <div
          key={segment.id}
          role="listitem"
          className={cn(
            'flex min-w-0 flex-col items-start',
            compact ? 'gap-1' : 'gap-1.5',
          )}
        >
          <span
            title={`${segment.label} (${segment.positions}): ${segment.detail}`}
            className={cn(
              'inline-flex items-center justify-center rounded-[8px] border font-mono font-semibold tracking-[0.03em] transition-colors',
              compact
                ? 'min-h-[28px] px-2 text-[12.5px]'
                : 'min-h-[34px] px-2.5 text-[14px]',
              SEGMENT_TONE_CLASSES[segment.tone],
            )}
          >
            {segment.chars}
          </span>
          <span className="flex flex-col px-0.5 leading-tight">
            <span
              className={cn(
                'font-semibold whitespace-nowrap',
                compact ? 'text-[10.5px] text-copy' : 'text-[11.5px] text-ink',
                segment.issueSeverity === 'ERROR' && 'text-invalid',
                segment.issueSeverity === 'WARNING' && 'text-warning',
              )}
            >
              {segment.label}
            </span>
            {!compact && (
              <span
                className={cn(
                  'mt-0.5 text-[11px] whitespace-nowrap text-copy',
                  segment.issueSeverity === 'ERROR' && 'text-invalid',
                  segment.issueSeverity === 'WARNING' && 'text-warning',
                )}
              >
                {segment.detail}
              </span>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}
