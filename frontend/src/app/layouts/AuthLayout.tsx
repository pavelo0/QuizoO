import { QMascot } from '@/shared/ui/mascot/QMascot';
import { Brand, ThemeLocaleControls } from '@/shared/ui';
import { useI18n } from '@/shared/i18n/useI18n';
import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';

const panelPoints = [
  ['auth.panelCards', 'auth.panelCardsHint', 'bg-(--primary-accent)'],
  ['auth.panelQuiz', 'auth.panelQuizHint', 'bg-(--secondary-accent)'],
  ['auth.panelReview', 'auth.panelReviewHint', 'bg-(--accent-yellow)'],
] as const;

export default function AuthLayout() {
  const { t } = useI18n();

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prevHtml = html.style.overflow;
    const prevBody = body.style.overflow;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    return () => {
      html.style.overflow = prevHtml;
      body.style.overflow = prevBody;
    };
  }, []);

  return (
    <div className="auth-screen flex bg-(--bg-color) text-(--text-primary)">
      <aside className="auth-panel landing-rise sticky top-0 hidden h-dvh w-[min(42vw,440px)] shrink-0 flex-col border-r border-(--border-default) px-8 lg:flex">
        <div className="flex h-14 items-center">
          <Brand />
        </div>
        <div className="flex min-h-0 flex-1 flex-col justify-center pb-6">
          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-7 left-6 h-[92px] w-[150px] rounded-[16px] border border-(--border-default) bg-(--surface-color) shadow-[0_10px_24px_color-mix(in_srgb,var(--text-primary)_5%,transparent)] -rotate-6"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -top-2 left-14 h-[92px] w-[150px] rounded-[16px] border border-(--border-default) bg-(--purple-tint) rotate-3"
            />
            <div className="relative grid grid-cols-[7.25rem_minmax(0,1fr)] items-end gap-3">
              <QMascot className="w-[7.25rem]" />
              <p className="pb-2 font-(family-name:--font-brand) text-[1.45rem] leading-[1.15] font-extrabold tracking-[-0.03em] text-(--text-primary)">
                {t('auth.panelLine')}
              </p>
            </div>
            <ul className="mt-6 grid gap-2.5">
              {panelPoints.map(([title, hint, dot]) => (
                <li key={title} className="flex items-baseline gap-2.5">
                  <span
                    aria-hidden
                    className={`size-1.5 shrink-0 translate-y-[-1px] rounded-full ${dot}`}
                  />
                  <span className="text-sm leading-snug text-(--text-secondary)">
                    <span className="font-semibold text-(--text-primary)">
                      {t(title)}
                    </span>
                    <span> — {t(hint)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="pb-6 font-(family-name:--font-jetbrains-mono) text-[10px] tracking-[0.14em] text-(--text-secondary) uppercase">
          © {new Date().getFullYear()} QuizoO
        </p>
      </aside>

      <div className="auth-screen-column flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center justify-between px-4 sm:px-5 lg:hidden">
          <Brand className="text-[1.35rem]" />
          <ThemeLocaleControls />
        </header>

        <main className="auth-screen-main flex flex-1 items-center justify-center px-4 sm:px-6">
          <div className="landing-rise landing-d1 w-full max-w-[400px]">
            <div className="mb-4 hidden justify-end lg:flex">
              <ThemeLocaleControls />
            </div>
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
