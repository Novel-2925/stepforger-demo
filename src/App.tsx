import { Toaster } from 'sonner';
import { GameProvider } from './contexts/GameContext';
import { ScreenRouter } from './components/ScreenRouter';

export function App() {
  return (
    <GameProvider>
      <div className="min-h-screen w-full bg-sky">
        <ScreenRouter />
      </div>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            border: '3px solid #1b1d1f',
            borderRadius: 14,
            boxShadow: '0 4px 0 0 #1b1d1f',
            fontFamily: 'Fredoka, system-ui, sans-serif',
            fontWeight: 600
          }
        }} />
      
    </GameProvider>);

}