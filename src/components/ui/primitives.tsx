import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X, AlertTriangle, Inbox } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'champagne';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary:
        'bg-[var(--theme-primary)] text-white hover:bg-[var(--theme-primary-hover)] shadow-sm',
      secondary:
        'bg-[var(--theme-surface-2)] text-[var(--theme-text)] hover:opacity-90 border border-[var(--theme-border)]',
      outline:
        'bg-transparent border border-[var(--theme-border)] text-[var(--theme-text)] hover:bg-[var(--theme-surface-2)]',
      ghost:
        'bg-transparent text-[var(--theme-text-secondary)] hover:bg-[var(--theme-surface-2)] hover:text-[var(--theme-text)]',
      danger:
        'bg-[var(--theme-danger)] text-white hover:opacity-90 shadow-sm',
      champagne:
        'bg-[var(--theme-champagne)] text-[#2A1F26] hover:opacity-90 font-semibold shadow-sm',
    };
    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-8 px-3 text-xs rounded-[8px] gap-1.5',
      md: 'h-9 px-4 text-sm rounded-[8px] gap-2',
      lg: 'h-10 px-5 text-sm rounded-[8px] gap-2',
      icon: 'h-9 w-9 rounded-[8px] p-0 justify-center',
    };
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'bg-[var(--theme-surface)] border border-[var(--theme-border)] rounded-[12px] shadow-[0_1px_2px_rgba(48,39,48,0.04)]',
        className,
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'h-9 w-full rounded-[8px] border border-[var(--theme-border)] bg-[var(--theme-surface)] px-3 text-sm text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)] focus:border-[var(--theme-primary)] focus:outline-none disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'min-h-[84px] w-full rounded-[8px] border border-[var(--theme-border)] bg-[var(--theme-surface)] px-3 py-2 text-sm text-[var(--theme-text)] placeholder:text-[var(--theme-text-muted)] focus:border-[var(--theme-primary)] focus:outline-none disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'h-9 w-full rounded-[8px] border border-[var(--theme-border)] bg-[var(--theme-surface)] px-3 text-sm text-[var(--theme-text)] focus:border-[var(--theme-primary)] focus:outline-none disabled:opacity-50 cursor-pointer',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn('block text-xs font-medium text-[var(--theme-text-secondary)] mb-1', className)}
      {...props}
    />
  );
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = status.toLowerCase();
  let tone = 'bg-[var(--theme-surface-2)] text-[var(--theme-text-secondary)] border-[var(--theme-border)]';
  if (
    s.includes('confirm') ||
    s.includes('completed') ||
    s.includes('approved') ||
    s.includes('attending') ||
    s === 'paid' ||
    s.includes('paid —') ||
    s.includes('delivered') ||
    s.includes('accepted') ||
    s === 'active' ||
    s === 'closed' ||
    s === 'present' ||
    s === 'ready'
  ) {
    tone = 'bg-[#278266]/12 text-[var(--theme-success)] border-[#278266]/25';
  } else if (
    s.includes('pending') ||
    s.includes('awaiting') ||
    s.includes('review') ||
    s.includes('progress') ||
    s.includes('partial') ||
    s.includes('tentative') ||
    s.includes('planning') ||
    s.includes('preparing') ||
    s.includes('development') ||
    s.includes('coordination') ||
    s.includes('hold') ||
    s.includes('negotiation') ||
    s.includes('scheduled')
  ) {
    tone = 'bg-[#B47C29]/12 text-[var(--theme-warning)] border-[#B47C29]/25';
  } else if (
    s.includes('overdue') ||
    s.includes('lost') ||
    s.includes('declined') ||
    s.includes('cancel') ||
    s.includes('reject') ||
    s.includes('delay') ||
    s.includes('blocked') ||
    s.includes('urgent') ||
    s.includes('damaged') ||
    s.includes('expired')
  ) {
    tone = 'bg-[#C44555]/12 text-[var(--theme-danger)] border-[#C44555]/25';
  } else if (
    s.includes('new') ||
    s.includes('shared') ||
    s.includes('invited') ||
    s.includes('qualified') ||
    s.includes('issued') ||
    s.includes('assigned') ||
    s.includes('converted') ||
    s.includes('remote')
  ) {
    tone = 'bg-[#527BA8]/12 text-[var(--theme-info)] border-[#527BA8]/25';
  }

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap',
        tone,
        className,
      )}
    >
      {status}
    </span>
  );
}

export function PageHeader({
  title,
  subtitle,
  editorial = false,
  actions,
}: {
  title: string;
  subtitle?: string;
  editorial?: boolean;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div className="min-w-0">
        <h1
          className={cn(
            'text-2xl font-bold tracking-tight text-[var(--theme-text)] truncate',
            editorial && 'font-editorial text-3xl font-semibold',
          )}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-[var(--theme-text-secondary)] mt-0.5">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex items-center flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({
  label,
  value,
  sublabel,
  icon,
  tone = 'primary',
  onClick,
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  tone?: 'primary' | 'champagne' | 'success' | 'warning' | 'danger' | 'info';
  onClick?: () => void;
}) {
  const toneClasses = {
    primary: 'bg-[var(--theme-primary)]/10 text-[var(--theme-primary)]',
    champagne: 'bg-[var(--theme-champagne)]/18 text-[var(--theme-warning)]',
    success: 'bg-[#278266]/12 text-[var(--theme-success)]',
    warning: 'bg-[#B47C29]/12 text-[var(--theme-warning)]',
    danger: 'bg-[#C44555]/12 text-[var(--theme-danger)]',
    info: 'bg-[#527BA8]/12 text-[var(--theme-info)]',
  };
  return (
    <Card
      onClick={onClick}
      className={cn(
        'p-4 flex items-start justify-between gap-3 transition-all',
        onClick && 'cursor-pointer hover:border-[var(--theme-primary)]/50 hover:shadow-md',
      )}
    >
      <div className="min-w-0">
        <div className="text-xs font-medium text-[var(--theme-text-secondary)] truncate">{label}</div>
        <div className="text-xl font-heading font-bold text-[var(--theme-text)] mt-1 tabular-nums">
          {value}
        </div>
        {sublabel && (
          <div className="text-[11px] text-[var(--theme-text-muted)] mt-1 truncate">{sublabel}</div>
        )}
      </div>
      {icon && (
        <div className={cn('p-2.5 rounded-[10px] shrink-0', toneClasses[tone])}>{icon}</div>
      )}
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      <div className="w-12 h-12 rounded-full bg-[var(--theme-surface-2)] flex items-center justify-center text-[var(--theme-primary)] mb-3">
        {icon || <Inbox className="w-5 h-5" />}
      </div>
      <h3 className="font-heading font-semibold text-base text-[var(--theme-text)]">{title}</h3>
      <p className="text-sm text-[var(--theme-text-secondary)] mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidth = 'max-w-2xl',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px]" />
        <DialogPrimitive.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[calc(100%-24px)] -translate-x-1/2 -translate-y-1/2 rounded-[14px] border border-[var(--theme-border)] bg-[var(--theme-surface)] shadow-2xl max-h-[90vh] flex flex-col focus:outline-none',
            maxWidth,
          )}
        >
          <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--theme-border)]">
            <div className="min-w-0">
              <DialogPrimitive.Title className="font-heading font-semibold text-lg text-[var(--theme-text)]">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="text-xs text-[var(--theme-text-secondary)] mt-0.5">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Close dialog"
              className="p-1.5 rounded-lg text-[var(--theme-text-muted)] hover:bg-[var(--theme-surface-2)] hover:text-[var(--theme-text)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </DialogPrimitive.Close>
          </div>
          <div className="p-5 overflow-y-auto flex-1">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={title} maxWidth="max-w-md">
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'p-2 rounded-lg shrink-0',
            danger
              ? 'bg-[#C44555]/12 text-[var(--theme-danger)]'
              : 'bg-[var(--theme-surface-2)] text-[var(--theme-primary)]',
          )}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-[var(--theme-text-secondary)] leading-relaxed">{description}</p>
      </div>
      <div className="flex justify-end gap-2 mt-6">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Cancel
        </Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          onClick={() => {
            onConfirm();
            onOpenChange(false);
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
