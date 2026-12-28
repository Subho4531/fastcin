import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-[4px] border px-2 text-[11.5px] leading-none font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        outline: 'border-border-strong bg-background text-muted-foreground',
        accent: 'border-accent-border bg-accent-soft text-accent-foreground',
        valid: 'border-[#b6d8c9] bg-[#ebf4f0] text-[#125841]',
        warning: 'border-[#e6cba7] bg-[#f9f0e3] text-[#8a4b08]',
        invalid: 'border-[#e2b5c0] bg-[#f9eaee] text-[#9b2642]',
        neutral: 'border-[#d5d3ce] bg-[#eae9e6] text-[#474643]',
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
