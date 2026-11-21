import React from 'react';
import { Music2Icon, Volume2Icon } from 'lucide-react';
import { useGame } from '../contexts/GameContext';
import type { Language, Quality } from '../types/game';
import { Modal } from './Modal';
import { Segmented } from './Segmented';
import { Toggle } from './Toggle';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const { settings, updateSettings, t } = useGame();

  return (
    <Modal open={open} onClose={onClose} title={t('settings')}>
      <div className="space-y-6">
        <section>
          <h3 className="mb-2 font-display text-base font-semibold">{t('language')}</h3>
          <Segmented<Language>
            label={t('language')}
            value={settings.language}
            onChange={(language) => updateSettings({ language })}
            options={[
            { value: 'en', label: 'English' },
            { value: 'fil', label: 'Tagalog' }]
            } />
          
        </section>

        <div className="flex items-center justify-between gap-3"><span className="font-bold">{settings.language === 'fil' ? 'Basahin nang malakas' : 'Read Aloud'}</span><Toggle checked={settings.readAloud !== false} onChange={(readAloud) => updateSettings({ readAloud })} label={settings.language === 'fil' ? 'Basahin nang malakas' : 'Read Aloud'} /></div>
        <AudioRow
          icon={<Volume2Icon className="h-5 w-5" />}
          label={t('sound')}
          enabled={settings.sound}
          volume={settings.soundVolume}
          onToggle={(sound) => updateSettings({ sound })}
          onVolume={(soundVolume) => updateSettings({ soundVolume })} />
        
        <AudioRow
          icon={<Music2Icon className="h-5 w-5" />}
          label={t('music')}
          enabled={settings.music}
          volume={settings.musicVolume}
          onToggle={(music) => updateSettings({ music })}
          onVolume={(musicVolume) => updateSettings({ musicVolume })} />
        

        <section>
          <h3 className="mb-1 font-display text-base font-semibold">{t('quality')}</h3>
          <p className="mb-2 text-sm text-muted">{t('qualityHint')}</p>
          <Segmented<Quality>
            label={t('quality')}
            value={settings.quality}
            onChange={(quality) => updateSettings({ quality })}
            options={[
            { value: 'low', label: t('low') },
            { value: 'medium', label: t('medium') },
            { value: 'high', label: t('high') }]
            } />
          
        </section>
      </div>
    </Modal>);

}

interface AudioRowProps {
  icon: React.ReactNode;
  label: string;
  enabled: boolean;
  volume: number;
  onToggle: (v: boolean) => void;
  onVolume: (v: number) => void;
}

function AudioRow({ icon, label, enabled, volume, onToggle, onVolume }: AudioRowProps) {
  const { t } = useGame();
  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-display text-base font-semibold">
          {icon}
          {label}
        </h3>
        <Toggle checked={enabled} onChange={onToggle} label={label} />
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(volume * 100)}
        disabled={!enabled}
        onChange={(e) => onVolume(Number(e.target.value) / 100)}
        aria-label={t('volume', { name: label })}
        className="w-full disabled:opacity-40" />
      
    </section>);

}
