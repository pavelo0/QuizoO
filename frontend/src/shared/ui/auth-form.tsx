import { cn } from '@/shared/lib/utils';
import { Eye, EyeOff } from 'lucide-react';

export const authLabelClass =
  'font-(family-name:--font-dm-sans) text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-(--text-secondary)';

export const authFieldClass = cn(
  'h-10 min-h-10 rounded-xl px-3.5 text-sm shadow-none md:text-sm',
);

export function AuthHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <header className="mb-3">
      <h1 className="font-(family-name:--font-syne) text-[1.35rem] leading-[1.2] font-extrabold tracking-[-0.03em] text-(--text-primary)">
        {title}
      </h1>
      {subtitle ? (
        <p className="mt-1 text-sm leading-snug text-(--text-secondary)">
          {subtitle}
        </p>
      ) : null}
    </header>
  );
}

export function AuthFieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      className="mt-1 font-(family-name:--font-dm-sans) text-xs text-destructive"
      role="alert"
    >
      {message}
    </p>
  );
}

export function AuthOrDivider({ label }: { label: string }) {
  return (
    <div
      className="flex items-center gap-3"
      role="separator"
      aria-orientation="horizontal"
    >
      <span className="h-px flex-1 bg-(--border-default)" aria-hidden />
      <span className="font-(family-name:--font-dm-sans) text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-(--text-secondary)">
        {label}
      </span>
      <span className="h-px flex-1 bg-(--border-default)" aria-hidden />
    </div>
  );
}

export function AuthPasswordToggle({
  shown,
  onToggle,
  label,
}: {
  shown: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className="absolute top-1/2 right-1.5 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-(--text-secondary) hover:text-(--text-primary)"
      aria-label={label}
      onClick={onToggle}
    >
      {shown ? (
        <EyeOff className="size-4" strokeWidth={1.5} />
      ) : (
        <Eye className="size-4" strokeWidth={1.5} />
      )}
    </button>
  );
}
