import { useEffect, useMemo, useState } from 'react';

import { parseBatch } from '@/core';
import { cn } from '@/lib/utils';
import {
  decomposeIdentifier,
  EXAMPLE_CIN_SEGMENTS,
  SEGMENT_TONE_CLASSES,
  type DecodedSegment,
} from '@/utils/cinSegments';

const SPECIMEN_ID = 'L17110MH1973PLC019786';
const CYCLE_MS = 2800;

function readSpecimen(): DecodedSegment[] {
  const parsed = parseBatch(SPECIMEN_ID).results[0];
  const segments = parsed ? decomposeIdentifier(parsed) : [];
  return segments.length > 0 ? segments : EXAMPLE_CIN_SEGMENTS;
}

/**
 * Live specimen strip in the hero's left column. The example CIN is decoded by
 * the shared core parser and a highlight walks its six segments, so the space
 * between the intro copy and the flags carries real, moving information.
 * Cycling pauses on hover and stops under prefers-reduced-motion.
 */
export function SpecimenStrip({ className }: { className?: string }) {
  const segments = useMemo(readSpecimen, []);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [motionOk, setMotionOk] = useState(false);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setMotionOk(!query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!motionOk || paused) return;
    const timer = window.setInterval(() => {
      setActive((index) => (index + 1) % segments.length);
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [motionOk, paused, segments.length]);

  const current = segments[active] ?? segments[0];
  if (!current) return null;

  return (
    <div
      className={cn('specimen', className)}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-[12px] font-medium tracking-[-0.005em] text-copy">
          <span className="specimen-dot" aria-hidden="true" />
          Live specimen
        </span>
        <span className="font-mono text-[11px] text-copy tabular-nums" aria-hidden="true">
          {String(active + 1).padStart(2, '0')}
          <span className="text-[#807d78]"> / {String(segments.length).padStart(2, '0')}</span>
        </span>
      </div>

      <p className="sr-only">
        Example CIN {SPECIMEN_ID} decoded:{' '}
        {segments.map((s) => `${s.chars}, ${s.label}: ${s.detail}`).join('. ')}.
      </p>

      <div className="specimen-code mt-2.5" aria-hidden="true">
        {segments.map((segment, index) => (
          <span
            key={segment.id}
            className={cn(
              'specimen-seg',
              index === active
                ? cn(SEGMENT_TONE_CLASSES[segment.tone], 'is-active')
                : 'is-idle',
            )}
          >
            {segment.chars}
          </span>
        ))}
      </div>

      <div
        className="mt-3 flex min-h-[22px] flex-wrap items-baseline gap-x-2 gap-y-0.5 border-t border-black/8 pt-2.5"
        aria-hidden="true"
      >
        <span key={current.id} className="specimen-detail flex flex-wrap items-baseline gap-x-1.5">
          <span className="text-[12.5px] font-semibold text-ink">{current.label}</span>
          <span className="text-[12.5px] text-copy">— {current.detail}</span>
        </span>
        <span className="ml-auto font-mono text-[10.5px] text-[#5f5d59] tabular-nums">
          {current.positions}
        </span>
      </div>
    </div>
  );
}
