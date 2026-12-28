import { Fragment } from 'react';

import { cn } from '@/lib/utils';
import type { ValidationIssue } from '@/core/types';

interface HighlightedCodeProps {
  value: string;
  issues: ValidationIssue[];
  className?: string;
}

interface MergedSpan {
  start: number;
  end: number;
  severity: 'ERROR' | 'WARNING';
  messages: string[];
}

/** Merge ERROR/WARNING spans (ERROR wins overlaps) and clamp bounds safely. */
function mergeSpans(issues: ValidationIssue[], maxLen: number): MergedSpan[] {
  const spans = issues
    .filter((i) => i.severity !== 'INFO')
    .map((i) => ({
      start: Math.max(0, Math.min(i.span[0], maxLen)),
      end: Math.max(0, Math.min(i.span[1], maxLen)),
      severity: i.severity as 'ERROR' | 'WARNING',
      message: `${i.segment}: ${i.message}`,
    }))
    .filter((i) => i.end > i.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);

  const merged: MergedSpan[] = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (last && span.start <= last.end) {
      last.end = Math.max(last.end, span.end);
      if (span.severity === 'ERROR') last.severity = 'ERROR';
      if (!last.messages.includes(span.message)) last.messages.push(span.message);
    } else {
      merged.push({
        start: span.start,
        end: span.end,
        severity: span.severity,
        messages: [span.message],
      });
    }
  }
  return merged;
}

/**
 * Renders a normalized identifier with failing characters underlined.
 * Errors use solid crimson underlines; warnings use dashed amber underlines.
 */
export function HighlightedCode({ value, issues, className }: HighlightedCodeProps) {
  const spans = mergeSpans(issues, value.length);
  if (spans.length === 0) {
    return <span className={cn('font-mono text-ink', className)}>{value}</span>;
  }

  const parts = [];
  let cursor = 0;
  spans.forEach((span, index) => {
    if (span.start > cursor) {
      parts.push(<Fragment key={`t-${index}`}>{value.slice(cursor, span.start)}</Fragment>);
    }
    parts.push(
      <mark
        key={`m-${index}`}
        title={span.messages.join(' · ')}
        className={cn(
          span.severity === 'ERROR' ? 'issue-underline' : 'issue-underline-warning',
        )}
      >
        {value.slice(span.start, span.end)}
      </mark>,
    );
    cursor = span.end;
  });
  if (cursor < value.length) {
    parts.push(<Fragment key="tail">{value.slice(cursor)}</Fragment>);
  }

  return <span className={cn('font-mono text-ink', className)}>{parts}</span>;
}
