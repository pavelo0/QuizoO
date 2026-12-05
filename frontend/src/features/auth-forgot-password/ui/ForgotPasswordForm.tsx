import { getHomeRouteByRole, useAuthContext } from '@/features/auth-session';
import { BackLink, Button, Input } from '@/shared/ui';
import {
  AuthFieldError,
  AuthHeading,
  AuthPasswordToggle,
  authFieldClass,
  authLabelClass,
} from '@/shared/ui/auth-form';
import { apiErrorMessage } from '@/shared/lib/apiErrorMessage';
import { apiClient } from '@/shared/api/client';
import { useI18n } from '@/shared/i18n/useI18n';
import { fieldErrorsFromZod } from '@/shared/lib/zodFieldErrors';
import { cn } from '@/shared/lib/utils';
import {
  forgotPasswordEmailSchema,
  resetPasswordFormSchema,
  type ForgotPasswordEmailValues,
  type ResetPasswordFormValues,
} from '@/features/auth-session';
import type { ApiPublicUser } from '@/entities/user';
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof ForgotPasswordEmailValues, string>>
  >({});
  const [resetFieldErrors, setResetFieldErrors] = useState<
    Partial<Record<keyof ResetPasswordFormValues, string>>
  >({});
  const [pending, setPending] = useState(false);

  const { user, refresh } = useAuthContext();
  const { t } = useI18n();
  const navigate = useNavigate();
  const signedIn = Boolean(user);
  const passwordToggleLabel = showPassword
    ? t('auth.hidePassword')
    : t('auth.showPassword');

  useEffect(() => {
    if (user?.email) {
      setEmail(user.email);
    }
  }, [user?.email]);

  const handleSendCode = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const parsed = forgotPasswordEmailSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldErrors(fieldErrorsFromZod(parsed.error));
      return;
    }
    setFieldErrors({});

    setPending(true);
    try {
      const { data } = await apiClient.post<{ message: string }>(
        '/auth/forgot-password',
        { email: parsed.data.email },
      );

      setEmail(parsed.data.email);
      setCodeSent(true);
      toast.success(data.message);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const parsed = resetPasswordFormSchema.safeParse({
      password,
      passwordConfirm,
    });
    if (!parsed.success) {
      setResetFieldErrors(fieldErrorsFromZod(parsed.error));
      return;
    }
    setResetFieldErrors({});

    const trimmedCode = code.trim();
    if (!trimmedCode) {
      toast.error(t('auth.enterResetCode'));
      return;
    }

    setPending(true);
    try {
      const { data: signedInUser } = await apiClient.post<ApiPublicUser>(
        '/auth/reset-password',
        {
          email,
          code: trimmedCode,
          newPassword: parsed.data.password,
        },
      );
      await refresh();
      toast.success(t('auth.passwordUpdated'));
      navigate(getHomeRouteByRole(signedInUser.role), { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const handleResendCode = async () => {
    if (pending || !email) return;
    setPending(true);
    try {
      const { data } = await apiClient.post<{ message: string }>(
        '/auth/forgot-password',
        { email },
      );
      toast.success(data.message);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="w-full min-w-0">
      <AuthHeading
        title={t('auth.resetPasswordTitle')}
        subtitle={
          codeSent
            ? t('auth.resetForEmail', { email })
            : signedIn
              ? t('auth.signedInReset')
              : t('auth.forgotEmailHint')
        }
      />
      {!codeSent ? (
        <form
          className="flex flex-col gap-2.5"
          onSubmit={handleSendCode}
          noValidate
        >
          <div>
            <label
              htmlFor="forgot-email"
              className={cn(authLabelClass, 'mb-1 block')}
            >
              {t('auth.email')}
            </label>
            <Input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              readOnly={signedIn}
              aria-readonly={signedIn}
              aria-invalid={!!fieldErrors.email}
              className={cn(
                authFieldClass,
                fieldErrors.email && 'border-destructive',
                signedIn && 'cursor-not-allowed opacity-90',
              )}
            />
            <AuthFieldError message={fieldErrors.email} />
          </div>
          <Button
            variant="cta"
            size="cta"
            className="w-full"
            type="submit"
            disabled={pending}
          >
            {pending ? t('auth.sending') : t('auth.sendResetCode')}
          </Button>
          <p className="text-center font-(family-name:--font-dm-sans) text-sm text-(--text-secondary)">
            {signedIn ? (
              <BackLink
                to="/app/profile"
                className="h-auto px-0 font-(family-name:--font-dm-sans) text-sm font-semibold text-(--primary-accent) hover:bg-transparent hover:opacity-90"
              >
                {t('auth.backToProfile')}
              </BackLink>
            ) : (
              <BackLink
                to="/auth/login"
                className="h-auto px-0 font-(family-name:--font-dm-sans) text-sm font-semibold text-(--primary-accent) hover:bg-transparent hover:opacity-90"
              >
                {t('auth.backToLogin')}
              </BackLink>
            )}
          </p>
        </form>
      ) : (
        <form
          className="flex flex-col gap-2.5"
          onSubmit={handleResetPassword}
          noValidate
        >
          <div>
            <label
              htmlFor="forgot-code"
              className={cn(authLabelClass, 'mb-1 block')}
            >
              {t('auth.resetCode')}
            </label>
            <Input
              id="forgot-code"
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className={authFieldClass}
            />
          </div>
          <div>
            <label
              htmlFor="forgot-new-password"
              className={cn(authLabelClass, 'mb-1 block')}
            >
              {t('auth.newPassword')}
            </label>
            <div className="relative">
              <Input
                id="forgot-new-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
                aria-invalid={!!resetFieldErrors.password}
                className={cn(
                  authFieldClass,
                  'pr-11',
                  resetFieldErrors.password && 'border-destructive',
                )}
              />
              <AuthPasswordToggle
                shown={showPassword}
                onToggle={() => setShowPassword((value) => !value)}
                label={passwordToggleLabel}
              />
            </div>
            <AuthFieldError message={resetFieldErrors.password} />
          </div>
          <div>
            <label
              htmlFor="forgot-confirm-password"
              className={cn(authLabelClass, 'mb-1 block')}
            >
              {t('auth.confirmNewPassword')}
            </label>
            <Input
              id="forgot-confirm-password"
              name="passwordConfirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={passwordConfirm}
              onChange={(event) => setPasswordConfirm(event.target.value)}
              placeholder={t('auth.confirmPasswordPlaceholder')}
              aria-invalid={!!resetFieldErrors.passwordConfirm}
              className={cn(
                authFieldClass,
                resetFieldErrors.passwordConfirm && 'border-destructive',
              )}
            />
            <AuthFieldError message={resetFieldErrors.passwordConfirm} />
          </div>
          <Button
            variant="cta"
            size="cta"
            className="w-full"
            type="submit"
            disabled={pending}
          >
            {pending ? t('auth.saving') : t('auth.savePasswordAndSignIn')}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <button
              type="button"
              className="font-(family-name:--font-dm-sans) text-sm font-medium text-(--primary-accent) transition-opacity hover:opacity-90 disabled:opacity-50"
              onClick={handleResendCode}
              disabled={pending}
            >
              {t('auth.resendCode')}
            </button>
            {signedIn ? (
              <BackLink
                to="/app/profile"
                className="h-auto px-0 font-(family-name:--font-dm-sans) text-sm font-normal text-(--text-secondary) hover:bg-transparent hover:text-(--text-primary)"
              >
                {t('auth.backToProfile')}
              </BackLink>
            ) : (
              <button
                type="button"
                className="font-(family-name:--font-dm-sans) text-sm text-(--text-secondary) transition-colors hover:text-(--text-primary)"
                onClick={() => {
                  setCodeSent(false);
                  setCode('');
                  setPassword('');
                  setPasswordConfirm('');
                  setResetFieldErrors({});
                }}
                disabled={pending}
              >
                {t('auth.useDifferentEmail')}
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
