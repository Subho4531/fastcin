import { Badge } from '@/components/ui/badge';
import type { ValidityStatus } from '@/core/types';

const LABELS: Record<ValidityStatus, string> = {
  // Phase-1 checks the pattern only; a CIN has no checksum, so this never
  // proves the company exists. Existence needs the live registry check.
  'Valid Format': 'Pattern valid',
  'Valid with Warning': 'Pattern · warning',
  Invalid: 'Invalid',
};

const VARIANTS = {
  'Valid Format': 'valid',
  'Valid with Warning': 'warning',
  Invalid: 'invalid',
} as const;

type RegistryStatus = 'FOUND' | 'NOT_FOUND' | 'UNAVAILABLE';

/**
 * Status tag. When a live registry result is available it overrides the
 * structural pill: FOUND confirms existence, NOT_FOUND marks the row as not
 * in the registry (even though the pattern was valid), and UNAVAILABLE falls
 * back to an explicit "Unconfirmed" instead of implying validity.
 */
export function StatusPill({
  status,
  registryStatus,
  size = 'default',
  className,
}: {
  status: ValidityStatus;
  registryStatus?: RegistryStatus;
  size?: 'default' | 'sm';
  className?: string;
}) {
  let label = LABELS[status];
  let variant: (typeof VARIANTS)[ValidityStatus] = VARIANTS[status];
  let title: string | undefined;

  if (registryStatus === 'FOUND') {
    label = 'Found in registry';
    variant = 'valid';
    title = 'Pattern valid and found in the live registry.';
  } else if (registryStatus === 'NOT_FOUND') {
    label = 'Not in registry';
    variant = 'invalid';
    title = 'Pattern is well-formed, but the live registry returned no such company.';
  } else if (registryStatus === 'UNAVAILABLE') {
    label = 'Unconfirmed';
    variant = 'warning';
    title = 'Pattern is well-formed, but the live registry check was unavailable.';
  } else if (status !== 'Invalid') {
    title = 'Pattern matches the CIN/LLPIN format only — company existence has not been checked. Use “Verify live registry”.';
  }

  return (
    <Badge variant={variant} size={size} className={className} title={title}>
      {label}
    </Badge>
  );
}
