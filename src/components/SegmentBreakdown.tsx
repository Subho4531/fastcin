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
 * Renders each slice as a subtle tinted monospace pill with label and decoded
 * meaning underneath; invalid or warning slices shift to rose/amber automatically.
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
        compact ? 'gap-1.5' : 'gap-2',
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
              'inline-flex items-center justify-center rounded-md border font-mono font-semibold tracking-[0.04em] transition-colors',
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
                compact ? 'text-[10.5px] text-[#4a4a4a]' : 'text-[11px] text-[#2d2d2d]',
                segment.issueSeverity === 'ERROR' && 'text-[#961d3a]',
                segment.issueSeverity === 'WARNING' && 'text-[#8f470c]',
              )}
            >
              {segment.label}
            </span>
            {!compact && (
              <span
                className={cn(
                  'mt-0.5 text-[10.5px] whitespace-nowrap text-[#62605d]',
                  segment.issueSeverity === 'ERROR' && 'text-[#ad314d]',
                  segment.issueSeverity === 'WARNING' && 'text-[#a35613]',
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
