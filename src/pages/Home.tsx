import { useState } from 'react';
import { CoinsIcon, LogOutIcon, PencilIcon, PlayIcon, SettingsIcon, ShirtIcon, ShoppingBagIcon, StarIcon, ZapIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useGame } from '../contexts/GameContext';
import { BlockAvatar } from '../components/BlockAvatar';
import { BlockButton } from '../components/BlockButton';
import { ScreenShell } from '../components/ScreenShell';
import { SettingsModal } from '../components/SettingsModal';
import { Modal } from '../components/Modal';
import { stations } from '../data/stations';
import { lookForGender } from '../utils/avatar';
import { isStationUnlocked, LEVELS_PER_STATION, stationStars } from '../utils/levels';
import { MAX_ENERGY } from '../utils/energy';

export function Home() {
  const game = useGame();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const totalStars = stations.reduce((sum, station) => sum + stationStars(game.progress, station.id), 0);
  const maxStars = stations.length * LEVELS_PER_STATION * 5;
  const unlocked = stations.filter((_, index) => isStationUnlocked(game.progress, index)).length;
  const energyPercent = Math.max(0, Math.min(100, game.energy / MAX_ENERGY * 100));

  return (
    <ScreenShell hideSettingsButton showHelp>
      <main className="mx-auto grid min-h-[calc(100vh-78px)] max-w-6xl items-center gap-8 px-4 pb-8 lg:grid-cols-[minmax(0,1fr)_270px] lg:px-6">
        <section className="flex flex-col items-center rounded-3xl border-[3px] border-ink bg-white/80 p-5 text-center shadow-block sm:p-7">
          <h1><span className="font-display text-3xl font-bold">{game.t('studentDashboard')}</span></h1>
          <div className="mt-3 rounded-lg border-[3px] border-ink bg-white px-4 py-1 font-display text-xl font-bold shadow-block-sm">{game.playerName}</div>
          <div className="mt-1 flex h-44 w-full max-w-lg items-end justify-center overflow-hidden rounded-2xl border-[3px] border-ink bg-gradient-to-b from-sky to-white">
            <BlockAvatar look={lookForGender(game.equipped, game.gender, game.avatarId)} size={12} label={game.t('yourAvatar')} />
          </div>
          <div className="-mt-1 h-5 w-64 rounded-xl border-[3px] border-ink bg-grass" />
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <BlockButton variant="blue" onClick={() => game.go({ name: 'locker' })}>
              <ShirtIcon className="h-5 w-5" /> {game.t('changeOutfit')}
            </BlockButton>
            <BlockButton onClick={game.editProfile}>
              <PencilIcon className="h-5 w-5" /> {game.t('editProfile')}
            </BlockButton>
          </div>
          <div className="mt-5 grid w-full max-w-lg grid-cols-2 gap-3">
            <div className="rounded-xl border-[3px] border-ink bg-ryellow p-3 text-left shadow-block-sm">
              <div className="flex items-center gap-2 font-display font-bold"><CoinsIcon className="h-5 w-5" /> {game.t('coins')}</div>
              <p className="mt-1 text-2xl font-bold">{game.coins.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border-[3px] border-ink bg-white p-3 text-left shadow-block-sm">
              <div className="flex items-center justify-between font-display font-bold"><span className="flex items-center gap-2"><ZapIcon className="h-5 w-5 text-rblue" />{game.t('energy')}</span><span>{game.energy}/{MAX_ENERGY}</span></div>
              <div className="mt-2 h-4 overflow-hidden rounded-full border-2 border-ink bg-sky"><div className="h-full bg-rgreen transition-[width]" style={{ width: `${energyPercent}%` }} /></div>
            </div>
          </div>
          <dl className="mt-5 flex flex-wrap justify-center gap-8 font-display">
            <div><dt className="text-sm font-semibold text-ink/70">{game.t('starsCollected')}</dt><dd className="flex items-center justify-center gap-1.5 text-xl font-bold"><StarIcon className="h-5 w-5 fill-ryellow text-ink" strokeWidth={2.5} />{totalStars}<span className="text-base text-ink/60">/ {maxStars}</span></dd></div>
            <div><dt className="text-sm font-semibold text-ink/70">{game.t('stationsOpen')}</dt><dd className="text-xl font-bold">{unlocked}<span className="text-base text-ink/60"> / {stations.length}</span></dd></div>
          </dl>
        </section>

        <nav aria-label="Student menu" className="mx-auto flex w-full max-w-sm flex-col gap-4 lg:max-w-none">
          <BlockButton variant="green" size="lg" className="h-20 w-full text-2xl" onClick={() => game.go({ name: 'map' })}>
            <PlayIcon className="h-7 w-7 fill-white" /> {game.t('play')}
          </BlockButton>
          <BlockButton variant="yellow" size="lg" className="h-20 w-full text-2xl" onClick={() => game.go({ name: 'shop' })}>
            <ShoppingBagIcon className="h-7 w-7" /> {game.t('shop')}
          </BlockButton>
          <BlockButton size="lg" className="h-20 w-full text-2xl" onClick={() => setSettingsOpen(true)}>
            <SettingsIcon className="h-7 w-7" /> {game.t('settings')}
          </BlockButton>
          <BlockButton variant="red" size="md" className="mt-2 h-14 w-full text-lg" onClick={() => setLogoutOpen(true)}>
            <LogOutIcon className="h-5 w-5" /> {game.t('studentLogout')}
          </BlockButton>
        </nav>
      </main>
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <Modal open={logoutOpen} onClose={() => setLogoutOpen(false)} title={game.t('studentLogoutTitle')} headerColor="#e5373a">
        <p className="font-semibold leading-relaxed">{game.t('studentLogoutWarning')}</p>
        <div className="mt-6 flex justify-end gap-3">
          <BlockButton onClick={() => setLogoutOpen(false)} disabled={loggingOut}>{game.t('cancel')}</BlockButton>
          <BlockButton variant="red" disabled={loggingOut} onClick={() => {
            setLoggingOut(true);
            void game.logoutStudent().catch((error: unknown) => {
              setLoggingOut(false);
              setLogoutOpen(false);
              toast.error(error instanceof Error ? error.message : 'Could not log out of the student profile.');
            });
          }}>
            <LogOutIcon className="h-5 w-5" /> {loggingOut ? '…' : game.t('studentLogout')}
          </BlockButton>
        </div>
      </Modal>
    </ScreenShell>
  );
}
