import { ChangePasswordSection } from '@/features/change-password';
import { EditProfileSection } from '@/features/edit-profile';
import { useAuthContext } from '@/features/auth-session';
import { SignOutSection } from '@/features/sign-out';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar';
import {
  profileAvatarBackground,
  profileDisplayInitial,
} from '@/shared/lib/profileAvatar';
import { ProfileProgress } from '@/widgets/profile-progress';
import { useI18n } from '@/shared/i18n/useI18n';
import { Loader2 } from 'lucide-react';

const ProfilePage = () => {
  const { user } = useAuthContext();
  const { t } = useI18n();

  if (!user) {
    return (
      <div className="flex items-center gap-2 font-(family-name:--font-dm-sans) text-sm text-(--text-secondary)">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        {t('profile.loading')}
      </div>
    );
  }

  const hasCustomAvatar = Boolean(user.avatarMime);
  const avatarSrc = hasCustomAvatar
    ? `/api/users/me/avatar?v=${encodeURIComponent(user.updatedAt)}`
    : undefined;
  const avatarInstanceKey = `${user.avatarMime ?? 'generated'}-${user.updatedAt}`;
  const displayName =
    user.username?.trim() || user.email.split('@')[0] || user.email;

  return (
    <div className="flex w-full flex-col gap-12">
      <header className="flex flex-col gap-5">
        <div className="flex items-center gap-4 sm:gap-5">
          <Avatar
            key={avatarInstanceKey}
            className="size-16 border border-(--border-default) sm:size-[4.5rem]"
          >
            {avatarSrc ? (
              <AvatarImage src={avatarSrc} alt="" className="object-cover" />
            ) : null}
            <AvatarFallback
              delayMs={0}
              className="text-xl font-semibold text-white"
              style={{ backgroundColor: profileAvatarBackground(user.id) }}
            >
              {profileDisplayInitial(user.username, user.email)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="text-sm text-(--text-secondary)">
              {t('profile.title')}
            </p>
            <h1 className="mt-0.5 truncate font-(family-name:--font-syne) text-2xl font-extrabold tracking-[-0.03em] text-(--text-primary) sm:text-[1.75rem]">
              {displayName}
            </h1>
            <p className="mt-1 truncate text-sm text-(--text-secondary)">
              {user.email}
            </p>
          </div>
        </div>
        <p className="max-w-xl text-sm leading-relaxed text-(--text-secondary)">
          {t('profile.subtitle')}
        </p>
      </header>

      {!user.emailVerified ? (
        <div
          className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 font-(family-name:--font-dm-sans) text-sm text-(--text-primary)"
          role="status"
        >
          <p className="font-semibold text-amber-800 dark:text-amber-200">
            {t('profile.emailNotVerified')}
          </p>
          <p className="mt-1 text-(--text-secondary)">
            {t('profile.emailNotVerifiedHint')}
          </p>
        </div>
      ) : null}

      <ProfileProgress />

      <section
        className="flex flex-col gap-6"
        aria-labelledby="profile-account-heading"
      >
        <h2
          id="profile-account-heading"
          className="font-(family-name:--font-syne) text-lg font-bold text-(--text-primary)"
        >
          {t('profile.account')}
        </h2>
        <div className="flex flex-col gap-6">
          <EditProfileSection />
          <ChangePasswordSection />
          <SignOutSection />
        </div>
      </section>
    </div>
  );
};

export default ProfilePage;
