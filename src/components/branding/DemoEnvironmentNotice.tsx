import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export function DemoEnvironmentNotice({ className }: { className?: string }) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--theme-surface-2)] border border-[var(--theme-border)] text-[11px] text-[var(--theme-text-secondary)]',
        className,
      )}
    >
      <Info className="w-3.5 h-3.5 shrink-0 text-[var(--theme-primary)]" />
      <span className="truncate">
        Demonstration environment — fictional weddings, clients, vendors and financial transactions.
      </span>
    </div>
  );
}
