import { savedStudentProfiles, selectStudentProfile, setSeparateStudent, setProfileAccessCode } from '../lib/api';
import { useState } from 'react';
import { ArrowLeftIcon, CheckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { BlockAvatar } from '../components/BlockAvatar';
import { BlockButton } from '../components/BlockButton';
import { ScreenShell } from '../components/ScreenShell';
import { useGame } from '../contexts/GameContext';
import type { AvatarId, Gender } from '../types/game';
import { AVATAR_COLORS, lookForGender } from '../utils/avatar';

const NAME_MAX = 14;
const AVATARS: AvatarId[] = ['blue', 'red', 'green', 'purple'];

export function Onboarding() {
  const game = useGame();
  const [step, setStep] = useState<'name' | 'avatar'>(game.editingProfile ? 'avatar' : 'name');
  const [checking, setChecking] = useState(false);
  const [name, setName] = useState(game.playerName ?? '');
  const [gender, setGender] = useState<Gender | null>(game.gender);
  const [avatarId, setAvatarId] = useState<AvatarId>(game.avatarId);
  const [saving, setSaving] = useState(false);
  const [separate, setSeparate] = useState(false);
  const trimmed = name.trim();

  // Username-only login: an existing name opens that saved profile; a new name continues to avatar selection.
  const continueWithName = async () => {
    if (!trimmed || checking) return;
    setChecking(true);
    setSeparateStudent(separate);
    try {
      const loaded = await game.loginStudent(trimmed);
      if (!loaded) setStep('avatar');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not check that name. Try again.');
    } finally {
      setChecking(false);
    }
  };

  const submit = async () => {
    if (!gender || !trimmed || saving) return;
    setSaving(true);
    try {
      await game.completeStudentProfile(trimmed, gender, avatarId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not save the student profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenShell
      hideHud
      hideSettingsButton
      title={game.t('studentProfile')}
      onBack={() => {
        if (game.editingProfile) game.finishProfile();
        else if (step === 'avatar') setStep('name');
        else game.go({ name: 'welcome' });
      }}
    >
      <main className="mx-auto flex min-h-[calc(100vh-90px)] max-w-3xl flex-col items-center justify-center px-4 pb-10 text-center">
        <div className="w-full max-w-2xl rounded-3xl border-[3px] border-ink bg-white p-5 shadow-block sm:p-8">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border-2 border-ink bg-rgreen font-display font-bold text-white">{step === 'name' ? '1' : '2'}</div>
          <h1 className="mt-3 font-display text-3xl font-bold">{step === 'name' ? game.t('studentProfile') : game.t('chooseAvatar')}</h1>
          <p className="mt-2 font-semibold text-ink/75">{step === 'name' ? game.t('profilePrivacy') : game.t('avatarHint')}</p>

          {step === 'name' ? (
            <div className="mx-auto mt-7 max-w-md text-left">
              <label htmlFor="student-name" className="font-display font-semibold">{game.t('studentName')}</label>
              <input id="student-name" autoComplete="nickname" maxLength={NAME_MAX} value={name} onChange={(event) => setName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void continueWithName(); }} className="mt-1 h-14 w-full rounded-xl border-[3px] border-ink bg-white px-4 text-center font-display text-xl font-semibold focus:outline-none focus:ring-4 focus:ring-rblue/30" />
              <p className="mt-1 text-right text-xs font-bold text-muted">{name.length}/{NAME_MAX}</p>
              {savedStudentProfiles().length > 0 && <label className="mt-3 block">Saved student profile<select aria-label="Saved student profile" className="block w-full rounded-lg border-2 border-ink p-2" defaultValue="" onChange={e => { const id = Number(e.target.value); selectStudentProfile(id); setName(savedStudentProfiles().find(p => p.id === id)!.name); setSeparate(false); }}><option value="" disabled>Choose a saved profile</option>{savedStudentProfiles().map(p => <option value={p.id} key={p.id}>{p.name} (SF-{p.id})</option>)}</select></label>}
              <details className="mt-3"><summary>Restore a profile on a new device</summary><label>Profile access code<input type="text" className="block w-full border p-2" onChange={e=>setProfileAccessCode(e.target.value)} /></label></details>
              <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={separate} onChange={e => { setSeparate(e.target.checked); setSeparateStudent(e.target.checked); }} />Create a separate student profile</label>
              <BlockButton variant="green" size="lg" className="mt-5 w-full" disabled={!trimmed || checking || !game.cloudReady} onClick={() => void continueWithName()}>{checking ? '…' : game.t('continue')}</BlockButton>
            </div>
          ) : (
            <>
              <div className="mt-5 flex justify-center gap-3">
                {(['male', 'female'] as const).map((option) => (
                  <button key={option} type="button" onClick={() => setGender(option)} aria-pressed={gender === option} className={`rounded-xl border-[3px] border-ink px-5 py-2 font-display font-semibold shadow-block-sm ${gender === option ? 'bg-rgreen text-white' : 'bg-white'}`}>{game.t(option)}</button>
                ))}
              </div>
              <div className="mt-5 flex min-h-40 items-end justify-center rounded-2xl border-2 border-ink bg-sky pt-2">
                <BlockAvatar look={lookForGender(game.equipped, gender, avatarId)} size={10} label={trimmed || game.t('yourAvatar')} />
              </div>
              <div className="mt-4 grid grid-cols-4 gap-3">
                {AVATARS.map((id) => (
                  <button key={id} type="button" onClick={() => setAvatarId(id)} aria-label={`${game.t('chooseAvatar')} ${id}`} aria-pressed={avatarId === id} className={`flex flex-col items-center gap-1 rounded-xl border-[3px] border-ink bg-white p-2 shadow-block-sm ${avatarId === id ? 'ring-4 ring-rgreen ring-offset-2' : ''}`}>
                    <span className="h-7 w-full rounded-md border-2 border-ink" style={{ background: AVATAR_COLORS[id].shirt }} />
                    <span className="flex h-5 w-full items-center justify-center text-rgreen">{avatarId === id && <CheckIcon className="h-4 w-4" strokeWidth={4} />}</span>
                  </button>
                ))}
              </div>
              {!gender && <p className="mt-3 text-sm font-bold text-rred">{game.t('whoAreYou')}</p>}
              <div className="mt-6 flex gap-3">
                <BlockButton onClick={() => (game.editingProfile ? game.finishProfile() : setStep('name'))}><ArrowLeftIcon className="h-5 w-5" /> {game.t('back')}</BlockButton>
                <BlockButton variant="green" size="lg" className="flex-1" disabled={!gender || saving} onClick={() => void submit()}>{saving ? '…' : game.t('continue')}</BlockButton>
              </div>
            </>
          )}
        </div>
      </main>
    </ScreenShell>
  );
}
