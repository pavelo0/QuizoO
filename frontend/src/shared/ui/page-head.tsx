import type { ReactNode } from 'react';

import { cn } from '@/shared/lib/utils';
import { HeadingHint } from '@/shared/ui/heading-hint';

type PageHeadProps = {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  hint?: string;
  hintLabel?: string;
  id?: string;
  className?: string;
};

export function PageHead({
  title,
  subtitle,
  action,
  hint,
  hintLabel,
  id,
  className,
}: PageHeadProps) {
  const showHint = Boolean(hint && hintLabel);

  return (
    <header
      className={cn(
        'mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className={cn('min-w-0', showHint && 'relative z-10')}>
        <div className={cn(showHint && 'flex items-stretch gap-1.5')}>
          <h1
            id={id}
            className={cn(
              'font-(family-name:--font-syne) text-[1.75rem] leading-[1.18] font-extrabold tracking-[-0.03em] text-(--text-primary) sm:text-[2rem]',
              showHint && 'min-w-0',
            )}
          >
            {title}
          </h1>
          {hint && hintLabel ? (
            <HeadingHint label={hintLabel} text={hint} />
          ) : null}
        </div>
        {subtitle ? (
          <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </header>
  );
}
