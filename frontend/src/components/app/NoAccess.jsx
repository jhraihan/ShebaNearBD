import { House, LogIn, ShieldAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '@/app/auth-context';
import { Button, Card } from '@/components/ui';
import { homePathForRole } from '@/lib/constants';
import Logo from './Logo';

export default function NoAccess({ roles }) {
  const { t } = useTranslation();
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const switchAccount = () => {
    signOut();
    navigate('/login', { replace: true, state: { from: location } });
  };

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <Card className="w-full max-w-md space-y-5 text-center">
        <div className="flex justify-center">
          <Logo />
        </div>
        <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-amber-50 text-amber-600">
          <ShieldAlert className="size-8" aria-hidden="true" />
        </span>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-ink-900">
            {t('access.title', { role: roles.map((role) => t(`roles.${role}`)).join(', ') })}
          </h1>
          <p className="text-gray-600">
            {t('access.signedInAs', { name: user.full_name, role: t(`roles.${user.role}`) })}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Button icon={LogIn} onClick={switchAccount} fullWidth>
            {t('access.switch')}
          </Button>
          <Button
            as={Link}
            to={homePathForRole(user.role)}
            variant="outline"
            icon={House}
            fullWidth
          >
            {t('access.home')}
          </Button>
        </div>
      </Card>
    </main>
  );
}
