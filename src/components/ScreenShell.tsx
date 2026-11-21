import React, { useRef, useState } from 'react';
import { ArrowLeftIcon, SettingsIcon, ShoppingCartIcon, Volume2Icon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import { BlockButton } from './BlockButton';
import { HelpModal } from './HelpModal';
import { ResourceHud } from './ResourceHud';
import { SettingsModal } from './SettingsModal';
import { SkyClouds } from './SkyClouds';
import { Modal } from './Modal';
import { ReadAloud } from './ReadAloud';
interface ScreenShellProps {
  children: React.ReactNode;
  title?: string;
  onBack?: () => void;
  showHelp?: boolean;
  showShop?: boolean;
  hideHud?: boolean;
  hideSettingsButton?: boolean;
  leading?: React.ReactNode;
}
export function ScreenShell({
  children,
  title,
  onBack,
  showHelp,
  showShop,
  hideHud,
  hideSettingsButton,
  leading
}: ScreenShellProps) {
  const {
    t,
    settings,
    go
  } = useGame();
  const [modal, setModal] = useState<'settings' | 'help' | 'speech' | null>(null);
  const [speech, setSpeech] = useState('');
  const shell = useRef<HTMLDivElement>(null);
  return <div ref={shell} className="relative min-h-screen w-full overflow-hidden bg-sky font-body text-ink">
      {settings.quality !== 'low' && <SkyClouds animate={settings.quality === 'high'} />}

      <header className="relative z-10 flex items-center gap-3 px-4 py-3 lg:px-6">
        {onBack && <BlockButton size="icon" onClick={onBack} aria-label={t('back')}>
            <ArrowLeftIcon className="h-5 w-5" strokeWidth={3} />
          </BlockButton>}
        {title && <h1 className="truncate font-display text-2xl font-bold text-ink sm:text-3xl">{title}</h1>}
        {leading}
        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <BlockButton size="icon" aria-label={settings.language === 'fil' ? 'Basahin ang screen' : 'Read screen'} onClick={() => { setSpeech(shell.current?.querySelector('main')?.innerText ?? title ?? ''); setModal('speech'); }}><Volume2Icon className="h-5 w-5" /></BlockButton>
          {!hideHud && <ResourceHud />}
          {showShop && <BlockButton size="icon" variant="yellow" onClick={() => go({
          name: 'shop'
        })} aria-label={t('shop')}>
              <ShoppingCartIcon className="h-5 w-5" strokeWidth={2.5} />
            </BlockButton>}
          {showHelp && <BlockButton size="icon" variant="green" onClick={() => setModal('help')} aria-label={t('help')}>
              <span className="h-5 w-5" aria-hidden>?</span>
            </BlockButton>}
          {!hideSettingsButton && <BlockButton size="icon" onClick={() => setModal('settings')} aria-label={t('settings')}>
              <SettingsIcon className="h-5 w-5" strokeWidth={2.5} />
            </BlockButton>}
        </div>
      </header>

      <div className="relative z-10">{children}</div>

      <SettingsModal open={modal === 'settings'} onClose={() => setModal(null)} />
      <HelpModal open={modal === 'help'} onClose={() => setModal(null)} />
      <Modal open={modal === 'speech'} title={settings.language === 'fil' ? 'Pagbasa nang malakas sa laro' : 'In-app Read Aloud'} onClose={() => setModal(null)}><ReadAloud text={speech} />{settings.readAloud === false && <p>{settings.language === 'fil' ? 'Buksan ang pagbasa nang malakas sa Mga Setting.' : 'Turn on Read Aloud in Settings.'}</p>}</Modal>
    </div>;
}
