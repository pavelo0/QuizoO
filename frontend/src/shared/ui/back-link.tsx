import { Button } from '@/shared/ui/button';
import { cn } from '@/shared/lib/utils';
import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

type BackLinkProps = {
  children: ReactNode;
  className?: string;
  to?: string;
  onClick?: () => void;
};

/**
 * Тихая текстовая ссылка «назад»: стрелка слева, без отдельной кнопки-плашки.
 * Размер и цвет как у ghost-кнопки на экране создания модуля.
 */
export function BackLink({ children, className, to, onClick }: BackLinkProps) {
  const label = (
    <>
      <ChevronLeft className="size-4 shrink-0" strokeWidth={2} aria-hidden />
      {children}
    </>
  );
  const buttonClass = cn('w-fit gap-1.5 rounded-xl px-2', className);

  if (to) {
    return (
      <Button asChild variant="ghost" className={buttonClass}>
        <Link to={to} onClick={onClick}>
          {label}
        </Link>
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      className={buttonClass}
      onClick={onClick}
    >
      {label}
    </Button>
  );
}
