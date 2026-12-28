import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] outline-none active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'rounded-full border border-[#1e1e1e] bg-[#1e1e1e] text-white hover:border-[#0c0c0c] hover:bg-[#0c0c0c]',
        secondary:
          'rounded-full border border-[#9b2642] bg-[#9b2642] text-white hover:border-[#7f1e36] hover:bg-[#7f1e36]',
        outline:
          'rounded-full border border-black/22 bg-white text-[#1e1e1e] hover:border-[#1e1e1e] hover:bg-[#f4f4f2]',
        ghost: 'rounded-full text-[#474643] hover:bg-black/6 hover:text-[#1e1e1e]',
        link: 'text-[#9b2642] underline-offset-4 hover:text-[#7f1e36] hover:underline',
      },
      size: {
        default: 'h-9 px-3.5 text-[13.5px] [&_svg]:size-4',
        sm: 'h-8 px-2.5 text-[13px] [&_svg]:size-3.5',
        lg: 'h-11 px-4.5 text-[14px] [&_svg]:size-4',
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
