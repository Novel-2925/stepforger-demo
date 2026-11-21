import { UserRoundIcon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import { BlockButton } from '../components/BlockButton';
import { Logo } from '../components/Logo';
import { ScreenShell } from '../components/ScreenShell';

export function Welcome() {
  const { go, t } = useGame();

  return (
    <ScreenShell hideHud hideSettingsButton>
      <main className="mx-auto flex min-h-[calc(100vh-72px)] max-w-5xl flex-col items-center justify-center px-4 pb-12 text-center">
        <h1><Logo /></h1>
        <p className="mt-5 font-display text-xl font-semibold text-ink/80 sm:text-2xl">{t('welcomeSubtitle')}</p>
        <div className="mt-10 grid w-full max-w-md gap-5">
          <BlockButton variant="red" size="lg" className="bg-[#df344f] h-28 flex-col gap-1 text-2xl" onClick={() => go({ name: 'studentSetup' })}>
            <UserRoundIcon className="h-8 w-8" strokeWidth={2.5} />
            {t('student')}
          </BlockButton>

        </div>
      </main>
    </ScreenShell>
  );
}
