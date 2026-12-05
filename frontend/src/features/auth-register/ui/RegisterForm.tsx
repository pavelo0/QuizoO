import { getHomeRouteByRole, useAuthContext } from '@/features/auth-session';
import { Button, Input } from '@/shared/ui';
import {
  AuthFieldError,
  AuthHeading,
  AuthOrDivider,
  AuthPasswordToggle,
  authFieldClass,
  authLabelClass,
} from '@/shared/ui/auth-form';
import { Checkbox } from '@/shared/ui/checkbox';
import { GoogleIcon } from '@/shared/ui/icons/GoogleIcon';
import { Label } from '@/shared/ui/label';
import { apiClient } from '@/shared/api/client';
import { apiErrorMessage } from '@/shared/lib/apiErrorMessage';
import { getGoogleAuthStartUrl } from '@/shared/lib/googleAuth';
import { useI18n } from '@/shared/i18n/useI18n';
import { cn } from '@/shared/lib/utils';
import { fieldErrorsFromZod } from '@/shared/lib/zodFieldErrors';
import {
  registerSchema,
  type RegisterFormValues,
} from '@/features/auth-session';
import type { ApiPublicUser } from '@/entities/user';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';

export function RegisterForm() {
  const [step, setStep] = useState<'credentials' | 'verification'>(
    'credentials',
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof RegisterFormValues, string>>
  >({});
  const [codeError, setCodeError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const { refresh } = useAuthContext();
  const { t } = useI18n();
  const navigate = useNavigate();
  const passwordToggleLabel = showPassword
    ? t('auth.hidePassword')
    : t('auth.showPassword');

  const handleCredentialsSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();

    const validatedData = registerSchema.safeParse({
      name,
      email,
      password,
      passwordConfirm,
      remember,
    });
    if (!validatedData.success) {
      setFieldErrors(fieldErrorsFromZod(validatedData.error));
      return;
    }
    setFieldErrors({});

    setPending(true);
    try {
      await apiClient.post<{
        message: string;
      }>('/auth/register', {
        email: validatedData.data.email,
        password: validatedData.data.password,
        username: validatedData.data.name.trim(),
      });

      setEmail(validatedData.data.email);
      toast.success(t('auth.accountCreated'));
      setStep('verification');
      setVerificationCode('');
      setCodeError(null);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const handleVerificationSubmit = async (
    e: React.FormEvent<HTMLFormElement>,
  ) => {
    e.preventDefault();
    const code = verificationCode.trim();
    if (!code) {
      setCodeError(t('auth.enterVerificationCode'));
      return;
    }
    setCodeError(null);
    setPending(true);
    try {
      const { data: verifiedUser } = await apiClient.post<ApiPublicUser>(
        '/auth/verify-email',
        {
          email,
          code,
          rememberMe: remember,
        },
      );
      await refresh();
      toast.success(t('auth.emailVerified'));
      navigate(getHomeRouteByRole(verifiedUser.role), { replace: true });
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
        '/auth/resend-verification',
        { email },
      );
      toast.success(data.message);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const handleBackToCredentials = () => {
    setStep('credentials');
    setVerificationCode('');
    setCodeError(null);
  };

  return (
    <div className="w-full min-w-0">
      {step === 'verification' ? (
        <>
          <AuthHeading
            title={t('auth.verifyEmailTitle')}
            subtitle={t('auth.verifyEmailBody')}
          />
          <form
            className="flex flex-col gap-2.5"
            onSubmit={handleVerificationSubmit}
            noValidate
          >
            <div>
              <label
                htmlFor="register-verification-code"
                className={cn(authLabelClass, 'mb-1 block')}
              >
                {t('auth.verificationCode')}
              </label>
              <Input
                id="register-verification-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="123456"
                value={verificationCode}
                onChange={(event) => {
                  setVerificationCode(event.target.value);
                  setCodeError(null);
                }}
                aria-invalid={!!codeError}
                className={cn(
                  authFieldClass,
                  codeError && 'border-destructive',
                )}
              />
              <AuthFieldError message={codeError ?? undefined} />
            </div>
            <Button
              variant="cta"
              size="cta"
              className="w-full"
              type="submit"
              disabled={pending}
            >
              {pending ? t('auth.verifying') : t('auth.verifyAndContinue')}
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
              <button
                type="button"
                className="font-(family-name:--font-dm-sans) text-sm text-(--text-secondary) transition-colors hover:text-(--text-primary) disabled:opacity-50"
                onClick={handleBackToCredentials}
                disabled={pending}
              >
                {t('auth.changeEmail')}
              </button>
            </div>
          </form>
        </>
      ) : (
        <>
          <AuthHeading
            title={t('auth.createAccountTitle')}
            subtitle={t('auth.createAccountSubtitle')}
          />
          <form
            className="flex flex-col gap-2.5"
            onSubmit={handleCredentialsSubmit}
            noValidate
          >
            <div>
              <label
                htmlFor="register-name"
                className={cn(authLabelClass, 'mb-1 block')}
              >
                {t('auth.name')}
              </label>
              <Input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={t('auth.namePlaceholder')}
                aria-invalid={!!fieldErrors.name}
                className={cn(
                  authFieldClass,
                  fieldErrors.name && 'border-destructive',
                )}
              />
              <AuthFieldError message={fieldErrors.name} />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className={cn(authLabelClass, 'mb-1 block')}
              >
                {t('auth.email')}
              </label>
              <Input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                aria-invalid={!!fieldErrors.email}
                className={cn(
                  authFieldClass,
                  fieldErrors.email && 'border-destructive',
                )}
              />
              <AuthFieldError message={fieldErrors.email} />
            </div>

            <div>
              <label
                htmlFor="register-password"
                className={cn(authLabelClass, 'mb-1 block')}
              >
                {t('auth.password')}
              </label>
              <div className="relative">
                <Input
                  id="register-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={t('auth.passwordPlaceholder')}
                  aria-invalid={!!fieldErrors.password}
                  className={cn(
                    authFieldClass,
                    'pr-11',
                    fieldErrors.password && 'border-destructive',
                  )}
                />
                <AuthPasswordToggle
                  shown={showPassword}
                  onToggle={() => setShowPassword((value) => !value)}
                  label={passwordToggleLabel}
                />
              </div>
              <AuthFieldError message={fieldErrors.password} />
            </div>

            <div>
              <label
                htmlFor="register-password-confirm"
                className={cn(authLabelClass, 'mb-1 block')}
              >
                {t('auth.confirmPassword')}
              </label>
              <div className="relative">
                <Input
                  id="register-password-confirm"
                  name="passwordConfirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={passwordConfirm}
                  onChange={(event) => setPasswordConfirm(event.target.value)}
                  placeholder={t('auth.confirmPasswordPlaceholder')}
                  aria-invalid={!!fieldErrors.passwordConfirm}
                  className={cn(
                    authFieldClass,
                    'pr-11',
                    fieldErrors.passwordConfirm && 'border-destructive',
                  )}
                />
                <AuthPasswordToggle
                  shown={showPassword}
                  onToggle={() => setShowPassword((value) => !value)}
                  label={passwordToggleLabel}
                />
              </div>
              <AuthFieldError message={fieldErrors.passwordConfirm} />
            </div>

            <div className="flex items-center gap-2.5">
              <Checkbox
                id="register-remember"
                checked={remember}
                onCheckedChange={(value) => setRemember(value === true)}
                className="size-[18px] rounded-md border-(--border-default) data-checked:border-(--primary-accent) data-checked:bg-(--primary-accent)"
              />
              <Label
                htmlFor="register-remember"
                className="cursor-pointer font-(family-name:--font-dm-sans) text-sm font-normal text-(--text-primary)"
              >
                {t('auth.rememberMe')}
              </Label>
            </div>

            <Button
              variant="cta"
              size="cta"
              className="w-full"
              type="submit"
              disabled={pending}
            >
              {pending ? t('auth.pleaseWait') : t('auth.signUp')}
            </Button>

            <AuthOrDivider label={t('auth.or')} />

            <Button
              type="button"
              variant="outlineSoft"
              size="outlineCompact"
              className="w-full gap-2"
              onClick={() => {
                window.location.href = getGoogleAuthStartUrl();
              }}
            >
              <GoogleIcon />
              {t('auth.continueWithGoogle')}
            </Button>

            <p className="text-center font-(family-name:--font-dm-sans) text-sm text-(--text-secondary)">
              {t('auth.alreadyHaveAccount')}{' '}
              <Link
                to="/auth/login"
                className="font-semibold text-(--primary-accent) transition-opacity hover:opacity-90"
              >
                {t('auth.logIn')}
              </Link>
            </p>
          </form>
        </>
      )}
    </div>
  );
}
