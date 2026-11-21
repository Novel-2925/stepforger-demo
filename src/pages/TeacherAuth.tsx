import scenery from '../../assets/graphics/village_background.png';
import React, { useEffect, useState } from 'react';
import { ArrowLeftIcon, GraduationCapIcon, EyeIcon, EyeOffIcon } from 'lucide-react';
import { toast } from 'sonner';
import { BlockButton } from '../components/BlockButton';
import { ScreenShell } from '../components/ScreenShell';
import { useGame } from '../contexts/GameContext';
import { createTeacherAccount, loginTeacher, restoreTeacherSession } from '../lib/api';

export function TeacherAuth() {
  const { go, t } = useGame();
  const [creating, setCreating] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void restoreTeacherSession().then((signedIn) => {
      if (signedIn && !cancelled) go({ name: 'teacherDashboard' });
    }).catch((error: unknown) => {
      if (!cancelled) toast.error(error instanceof Error ? error.message : 'Could not restore teacher sign-in.');
    });
    return () => { cancelled = true; };
  }, [go]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (creating && password !== confirm) { toast.error('Passwords do not match.'); return; }
    setBusy(true);
    try {
      if (creating) {
        await createTeacherAccount(username.trim(), password, confirm);
        go({ name: 'teacherDashboard' });
      } else {
        await loginTeacher(username.trim(), password);
        go({ name: 'teacherDashboard' });
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Teacher sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="teacher-world" style={{backgroundImage:`url(${scenery})`}}><ScreenShell hideHud hideSettingsButton title={t('teacherPortal')} onBack={() => go({ name: 'welcome' })}>
      <main className="mx-auto flex min-h-[calc(100vh-80px)] max-w-lg flex-col items-center justify-center px-4 pb-10">
        <div className="teacher-glass w-full p-6 sm:p-8">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-ink bg-rblue text-white shadow-block-sm">
            <GraduationCapIcon className="h-8 w-8" />
          </div>
          <h1 className="teacher-heading text-center text-3xl">{creating ? t('createAccount') : t('teacherLoginTitle')}</h1>
          <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-sky p-1">
            <button type="button" onClick={() => setCreating(false)} className={`rounded-lg px-3 py-2 font-display font-semibold ${!creating ? 'border-2 border-ink bg-white shadow-block-sm' : ''}`}>{t('login')}</button>
            <button type="button" onClick={() => setCreating(true)} className={`rounded-lg px-3 py-2 font-display font-semibold ${creating ? 'border-2 border-ink bg-white shadow-block-sm' : ''}`}>{t('createAccount')}</button>
          </div>
          <form className="mt-6 space-y-4" onSubmit={(event) => void submit(event)}>
            <label className="block font-display font-semibold">
              {t('username')}
              <input required minLength={3} maxLength={30} type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(event) => setUsername(event.target.value)} className="mt-1 h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 font-body focus:outline-none focus:ring-4 focus:ring-rblue/30" />
            </label>
            <label className="block font-display font-semibold">
              {t('password')}
              <input required type={showPassword ? 'text' : 'password'} maxLength={128} minLength={6} autoComplete={creating ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 h-12 w-full rounded-xl border-[3px] border-ink bg-white px-3 font-body focus:outline-none focus:ring-4 focus:ring-rblue/30" />
            </label>
            <button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="flex items-center gap-2 text-sm">{showPassword ? <EyeOffIcon className="h-5 w-5"/> : <EyeIcon className="h-5 w-5"/>}{showPassword ? 'Hide password' : 'Show password'}</button>
            {creating && <label className="block font-semibold">Confirm Password<input required type={showPassword ? 'text' : 'password'} minLength={6} maxLength={128} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} className="mt-1 h-12 w-full rounded-xl border-2 border-ink bg-white px-3" /></label>}
            {creating && <p className="text-sm font-semibold text-muted">{t('passwordHint')}</p>}
            <BlockButton type="submit" variant="blue" size="lg" className="w-full" disabled={busy}>
              {busy ? '…' : creating ? t('createAccount') : t('login')}
            </BlockButton>
          </form>
          <p className="mt-5 text-center text-sm font-semibold">
            {creating ? t('existingTeacherAccount') : t('noTeacherAccount')}{' '}
            <button type="button" onClick={() => setCreating(!creating)} className="font-display font-bold text-rblue underline decoration-2 underline-offset-2 hover:text-rgreen">
              {creating ? t('login') : t('createOne')}
            </button>
          </p>
          <BlockButton className="mt-5 w-full" onClick={() => go({ name: 'welcome' })}>
            <ArrowLeftIcon className="h-5 w-5" /> {t('backToWelcome')}
          </BlockButton>
        </div>
      </main>
    </ScreenShell></div>
  );
}
