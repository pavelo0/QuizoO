import { useI18n } from '@/shared/i18n/useI18n';
import { cn } from '@/shared/lib/utils';
import { Moon, Sun } from 'lucide-react';
import { Button } from './button';
import { useTheme } from './theme/useTheme';

type ThemeLocaleControlsProps = {
  className?: string;
};

export function ThemeLocaleControls({ className }: ThemeLocaleControlsProps) {
  const { theme, toggle } = useTheme();
  const { locale, setLocale, t } = useI18n();

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <Button
        type="button"
        variant="outlineSoft"
        size="icon-header"
        className="transition-colors hover:bg-(--blue-tint)"
        aria-label={
          theme === 'dark' ? t('common.lightMode') : t('common.darkMode')
        }
        onClick={toggle}
      >
        {theme === 'dark' ? (
          <Sun className="size-4" strokeWidth={1.5} />
        ) : (
          <Moon className="size-4" strokeWidth={1.5} />
        )}
      </Button>
      <Button
        type="button"
        variant="outlineSoft"
        size="icon-header"
        className="w-auto min-w-10 px-2.5 text-xs font-semibold uppercase transition-colors hover:bg-(--blue-tint)"
        aria-label={t('common.language')}
        onClick={() => setLocale(locale === 'en' ? 'ru' : 'en')}
      >
        {locale}
      </Button>
    </div>
  );
}
