import * as React from 'react';

import { cn } from '@/lib/utils';

interface TableProps extends React.ComponentProps<'table'> {
  /** Skip the internal overflow wrapper when the caller owns the single scroll container. */
  bare?: boolean;
}

function Table({ className, bare = false, ...props }: TableProps) {
  const table = (
    <table
      data-slot="table"
      className={cn('w-full table-fixed border-separate border-spacing-0 text-sm', className)}
      {...props}
    />
  );
  if (bare) return table;
  return (
    <div data-slot="table-container" className="w-full overflow-x-auto">
      {table}
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={cn('bg-[#f4f3f0]/95', className)} {...props} />;
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" className={className} {...props} />;
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return <tr data-slot="table-row" className={className} {...props} />;
}

function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'h-9 border-b border-black/10 bg-[#f4f3f0]/95 px-3 py-2 text-left align-middle text-[11px] font-medium whitespace-nowrap text-[#62605d] backdrop-blur-xs first:pl-5 last:pr-4',
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return (
    <td
      data-slot="table-cell"
      className={cn(
        'border-b border-black/7 px-3 py-3 align-top text-[13px] first:pl-5 last:pr-4',
        className,
      )}
      {...props}
    />
  );
}

export { Table, TableBody, TableCell, TableHead, TableHeader, TableRow };
