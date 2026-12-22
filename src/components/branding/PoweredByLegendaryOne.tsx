import { OFFICIAL_WEBSITE, cn } from '@/lib/utils';

interface PoweredByProps {
  className?: string;
  inverted?: boolean;
  compact?: boolean;
}

export function PoweredByLegendaryOne({ className, inverted = false, compact = false }: PoweredByProps) {
  return (
    <p
      className={cn(
        'text-[11px] leading-snug',
        inverted ? 'text-[#C0B1BF]' : 'text-[var(--theme-text-muted)]',
        compact && 'text-[10px]',
        className,
      )}
    >
      Powered by{' '}
      <a
        href={OFFICIAL_WEBSITE}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-semibold underline-offset-2 hover:underline transition-colors',
          inverted ? 'text-[#E4C593] hover:text-white' : 'text-[var(--theme-primary)]',
        )}
      >
        Legendary One
      </a>
    </p>
  );
}
