import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-[5px] border px-2 text-[11.5px] leading-none font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        outline: 'border-line-strong bg-white/70 text-copy',
        accent: 'border-crimson-border bg-crimson-soft text-crimson-deep',
        valid: 'border-[#b4d8c7] bg-[#eaf4ef] text-[#0f4f3a]',
        warning: 'border-[#e5c9a4] bg-[#f9f0e2] text-[#7d430a]',
        invalid: 'border-[#e4b9c4] bg-[#f9eaee] text-[#8a1f3b]',
        neutral: 'border-[#d5d3ce] bg-[#e9e8e5] text-[#4a4845]',
      },
      size: {
        default: 'h-6',
        sm: 'h-[22px] px-2 text-[11px]',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

function Badge({
  className,
  variant,
  size,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
