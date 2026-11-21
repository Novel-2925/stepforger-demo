import { useGame } from '../contexts/GameContext';
import { ScreenShell } from '../components/ScreenShell';
import { Wardrobe } from '../components/Wardrobe';
export function Locker() {
  const game = useGame();
  return <ScreenShell title={game.t('avatar')} onBack={() => game.go({name: 'home'})}><main className="mx-auto max-w-6xl px-3 pb-8"><Wardrobe /></main></ScreenShell>;
}
