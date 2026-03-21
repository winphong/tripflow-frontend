import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../utils/cn';

type SelectProps = React.ComponentProps<'select'> & {
  /** Applied to the wrapper div — use for layout classes like `flex-1` or `w-full` */
  className?: string;
};

export const Select = ({ className, children, ...props }: SelectProps) => (
  <div className={cn('relative', className)}>
    <select
      className="w-full px-3 py-2 pr-8 bg-zinc-800 border border-white/5 rounded-xl text-white appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500/50 transition-all"
      {...props}
    >
      {children}
    </select>
    <ChevronDown
      size={14}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none"
    />
  </div>
);
