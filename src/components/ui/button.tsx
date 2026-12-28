import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-full text-sm font-medium whitespace-nowrap outline-none select-none transition-[background-color,border-color,color,transform,box-shadow] duration-150 ease-out active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[#fbfaf8] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-45 disabled:active:scale-100 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'border border-[#1c1b1a] bg-[#1c1b1a] text-white shadow-[0_1px_2px_rgba(28,27,26,0.22),inset_0_1px_0_rgba(255,255,255,0.12)] hover:border-[#080808] hover:bg-[#080808]',
        secondary:
          'border border-[#a62b47] bg-[#a62b47] text-white shadow-[0_1px_2px_rgba(90,16,34,0.24),inset_0_1px_0_rgba(255,255,255,0.14)] hover:border-[#87203a] hover:bg-[#87203a]',
        outline:
          'border border-black/14 bg-white/80 text-ink shadow-[0_1px_2px_rgba(28,27,26,0.05),inset_0_1px_0_rgba(255,255,255,0.7)] hover:border-black/28 hover:bg-white',
        ghost: 'border border-transparent text-copy hover:bg-black/6 hover:text-ink',
        link: 'rounded-[6px] text-crimson underline-offset-4 hover:text-crimson-deep hover:underline',
      },
      size: {
        default: 'h-9 px-4 text-[13.5px] [&_svg]:size-4',
        sm: 'h-8 px-3 text-[12.5px] [&_svg]:size-3.5',
        lg: 'h-11 px-5 text-[14px] [&_svg]:size-4',
        icon: 'size-9 [&_svg]:size-4',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
