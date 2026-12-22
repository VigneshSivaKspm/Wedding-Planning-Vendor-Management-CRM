import { useState } from 'react';
import { LOCAL_LOGO_PATH, OFFICIAL_LOGO_URL, cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  inverted?: boolean;
  subtitle?: string;
}

const SIZE_MAP = {
  xs: 'h-6 w-auto',
  sm: 'h-8 w-auto',
  md: 'h-10 w-auto',
  lg: 'h-12 w-auto',
  xl: 'h-16 w-auto',
};

export function BrandLogo({
  className,
  size = 'md',
  showText = false,
  inverted = false,
  subtitle = 'Wedding CRM',
}: BrandLogoProps) {
  const [src, setSrc] = useState(LOCAL_LOGO_PATH);

  const handleError = () => {
    if (src !== OFFICIAL_LOGO_URL) {
      setSrc(OFFICIAL_LOGO_URL);
    }
  };

  return (
    <div className={cn('inline-flex items-center gap-2.5 min-w-0', className)}>
      <div
        className={cn(
          'shrink-0 rounded-lg p-1 flex items-center justify-center',
          inverted ? 'bg-white/95' : 'bg-white/90 border border-[var(--theme-border)]',
        )}
      >
        <img
          src={src}
          alt="Legendary One Official Logo"
          onError={handleError}
          className={cn(SIZE_MAP[size], 'object-contain select-none')}
        />
      </div>
      {showText && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'font-heading font-bold tracking-tight truncate text-sm',
              inverted ? 'text-white' : 'text-[var(--theme-text)]',
            )}
          >
            LEO Wedding CRM
          </div>
          {subtitle && (
            <div
              className={cn(
                'text-[10px] tracking-wide truncate',
                inverted ? 'text-[#DDB6C1]' : 'text-[var(--theme-text-muted)]',
              )}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
