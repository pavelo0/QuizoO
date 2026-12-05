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
import { apiErrorMessage } from '@/shared/lib/apiErrorMessage';
import { apiClient } from '@/shared/api/client';
import { getGoogleAuthStartUrl } from '@/shared/lib/googleAuth';
import { useI18n } from '@/shared/i18n/useI18n';
import { fieldErrorsFromZod } from '@/shared/lib/zodFieldErrors';
import { cn } from '@/shared/lib/utils';
import { loginSchema, type LoginFormValues } from '@/features/auth-session';
import type { ApiPublicUser } from '@/entities/user';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { Link, useNavigate } from 'react-router-dom';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof LoginFormValues, string>>
  >({});
  const [pending, setPending] = useState(false);

  const { refresh } = useAuthContext();
  const { t } = useI18n();
  const navigate = useNavigate();
  const passwordToggleLabel = showPassword
    ? t('auth.hidePassword')
    : t('auth.showPassword');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const validatedData = loginSchema.safeParse({
      email,
      password,
      remember,
    });
    if (!validatedData.success) {
      setFieldErrors(fieldErrorsFromZod(validatedData.error));
      return;
    }
    setFieldErrors({});

    setPending(true);
    try {
      const { data: signedInUser } = await apiClient.post<ApiPublicUser>(
        '/auth/login',
        {
          email: validatedData.data.email,
          password: validatedData.data.password,
          rememberMe: validatedData.data.remember,
        },
      );
      await refresh();
      toast.success(t('auth.signIn'));
      navigate(getHomeRouteByRole(signedInUser.role), { replace: true });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="w-full min-w-0">
      <AuthHeading
        title={t('auth.welcomeBackTitle')}
        subtitle={t('auth.welcomeBackSubtitle')}
      />
      <form
        className="flex flex-col gap-2.5"
        onSubmit={handleSubmit}
        noValidate
      >
        <div>
          <label
            htmlFor="login-email"
            className={cn(authLabelClass, 'mb-1 block')}
          >
            {t('auth.email')}
          </label>
          <Input
            id="login-email"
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
          <div className="mb-1 flex min-h-5 items-center justify-between gap-3">
            <label htmlFor="login-password" className={authLabelClass}>
              {t('auth.password')}
            </label>
            <Link
              to="/auth/forgot-password"
              className="font-(family-name:--font-dm-sans) text-sm font-medium text-(--primary-accent) transition-opacity hover:opacity-90"
            >
              {t('auth.forgotPassword')}
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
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

        <div className="flex items-center gap-2.5">
          <Checkbox
            id="login-remember"
            checked={remember}
            onCheckedChange={(value) => setRemember(value === true)}
            className="size-[18px] rounded-md border-(--border-default) data-checked:border-(--primary-accent) data-checked:bg-(--primary-accent)"
          />
          <Label
            htmlFor="login-remember"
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
          {pending ? t('auth.signingIn') : t('auth.logIn')}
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
          {t('auth.noAccount')}{' '}
          <Link
            to="/auth/register"
            className="font-semibold text-(--primary-accent) transition-opacity hover:opacity-90"
          >
            {t('auth.signUp')}
          </Link>
        </p>
      </form>
    </div>
  );
}
