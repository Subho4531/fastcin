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
        'w-full resize-y border-0 bg-transparent px-4 py-3 font-mono text-[13px] leading-6 tracking-[0.015em] text-ink outline-none',
        'placeholder:text-placeholder',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
