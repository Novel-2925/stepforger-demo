import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useGame } from '../contexts/GameContext';
import { useMusic } from '../hooks/useMusic';
import { Onboarding } from '../pages/Onboarding';
import { Welcome } from '../pages/Welcome';
import { Home } from '../pages/Home';
import { Level } from '../pages/Level';
import { Locker } from '../pages/Locker';
import { Shop } from '../pages/Shop';
import { Station } from '../pages/Station';
import { WorldMap } from '../pages/WorldMap';
import type { Screen } from '../types/game';

export function ScreenRouter() {
  const { screen, settings } = useGame();
  useMusic(settings.music, settings.musicVolume);

  return (
    <MotionConfig reducedMotion={settings.quality === 'low' ? 'always' : 'user'}>
      <AnimatePresence mode="wait">
        <motion.div
          key={screenKey(screen)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}>
          
          {renderScreen(screen)}
        </motion.div>
      </AnimatePresence>
    </MotionConfig>);

}

function renderScreen(screen: Screen) {
  switch (screen.name) {
    case 'welcome':
      return <Welcome />;
    case 'studentSetup':
      return <Onboarding />;
    case 'teacherAuth':
    case 'teacherDashboard':
      return <Welcome />;
    case 'home':
      return <Home />;
    case 'map':
      return <WorldMap />;
    case 'station':
      return <Station stationId={screen.stationId} />;
    case 'level':
      return <Level stationId={screen.stationId} mode={screen.mode} index={screen.index} boost={screen.boost} />;
    case 'shop':
      return <Shop initialTab={screen.tab} />;
    case 'locker':
      return <Locker />;
  }
}

function screenKey(screen: Screen): string {
  switch (screen.name) {
    case 'station':
      return `station-${screen.stationId}`;
    case 'level':
      return `level-${screen.runId}`;
    case 'shop':
      return `shop-${screen.tab ?? 'characters'}`;
    default:
      return screen.name;
  }
}