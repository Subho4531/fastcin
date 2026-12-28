import * as React from 'react';

import { cn } from '@/lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'h-9 w-full rounded-[6px] border border-black/22 bg-white px-3 text-[13px] text-[#1e1e1e] transition-colors duration-150 outline-none',
        'placeholder:text-[#787570]',
        'hover:border-[#1e1e1e] focus-visible:border-[#9b2642] focus-visible:ring-2 focus-visible:ring-[#9b2642]/18',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
