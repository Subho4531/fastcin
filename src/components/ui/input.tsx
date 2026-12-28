import * as React from 'react';

import { cn } from '@/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-9 w-full rounded-full border border-black/12 bg-white/75 px-3.5 text-[13px] text-ink transition-[border-color,box-shadow,background-color] duration-150 ease-out outline-none',
        'placeholder:text-placeholder',
        'hover:border-black/24 hover:bg-white/90 focus-visible:border-crimson focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-crimson/15',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
