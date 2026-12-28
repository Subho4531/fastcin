import { Badge } from '@/components/ui/badge';
import type { ValidityStatus } from '@/core/types';

const LABELS: Record<ValidityStatus, string> = {
  'Valid Format': 'Valid format',
  'Valid with Warning': 'Warning',
  Invalid: 'Invalid',
};

const VARIANTS = {
  'Valid Format': 'valid',
  'Valid with Warning': 'warning',
  Invalid: 'invalid',
} as const;

/** Minimal status tag (4px radius, deliberately distinct from pill buttons). */
export function StatusPill({
  status,
  size = 'default',
  className,
}: {
  status: ValidityStatus;
  size?: 'default' | 'sm';
  className?: string;
}) {
  return (
    <Badge variant={VARIANTS[status]} size={size} className={className}>
      {LABELS[status]}
    </Badge>
  );
}
