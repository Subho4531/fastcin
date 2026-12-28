import * as React from 'react';

import { cn } from '@/lib/utils';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      spellCheck={false}
      autoComplete="off"
      autoCapitalize="characters"
      wrap="off"
      className={cn(
        'w-full resize-y border-0 bg-transparent px-4 py-3 font-mono text-[13.5px] leading-6 tracking-[0.015em] text-slate-900 outline-none',
        'placeholder:text-slate-400',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
