// @vitest-environment jsdom
import React from 'react';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { render, screen, waitFor, cleanup, fireEvent, within, configure } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';

const PORT = 3088;
configure({ asyncUtilTimeout: 5000 });
const DB = '/tmp/sf-ui.db';
let proc: ChildProcess;
const realFetch = globalThis.fetch;

beforeAll(async () => {
  for (const f of [DB, DB + '-wal', DB + '-shm']) fs.rmSync(f, { force: true });
  proc = spawn('node', ['server/index.mjs'], { env: { ...process.env, PORT: String(PORT), DB_PATH: DB }, stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 1500));
  vi.stubGlobal('fetch', (url: string, init?: RequestInit) => realFetch(url.startsWith('/') ? `http://localhost:${PORT}${url}` : url, init));
  window.scrollTo = () => undefined;
  (window as any).AudioContext = class { createGain() { return { gain: { value: 0, setValueAtTime() {} }, connect() {} }; } createOscillator() { return { connect() {}, start() {}, stop() {}, frequency: { value: 0, setValueAtTime() {} } }; } destination = {}; currentTime = 0; resume() {} };
  (window as any).HTMLMediaElement.prototype.play = () => Promise.resolve();
  (window as any).HTMLMediaElement.prototype.pause = () => undefined;
});
afterAll(() => proc.kill());

async function boot() {
  cleanup();
  const { App } = await import('../src/App');
  return render(<App />);
}
const user = userEvent.setup();
const students = async () => {
  const profile = JSON.parse(localStorage.getItem('stepforger-student-profiles') ?? '[]').find((p: {name: string}) => p.name === 'Jescel');
  const r = await realFetch(`http://localhost:${PORT}/api/student/enter`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'Jescel', studentId: profile?.id, studentToken: profile?.token }) });
  return r.json();
};

test('student create -> avatar -> save -> logout -> re-enter same profile', async () => {
  await boot();
  await user.click(await screen.findByRole('button', { name: /student/i }));
  const input = await screen.findByLabelText(/student name/i);
  await user.type(input, 'Jescel');
  await user.click(screen.getByRole('button', { name: /continue/i }));

  // new name => gender + avatar step
  await screen.findByRole('button', { name: /^female$/i });
  await user.click(screen.getByRole('button', { name: /^female$/i }));
  const avatarBtns = screen.getAllByRole('button').filter((b) => /choose.*(purple)/i.test(b.getAttribute('aria-label') ?? ''));
  await user.click(avatarBtns[0]);
  await user.click(screen.getByRole('button', { name: /continue/i }));
  await screen.findByText('Jescel', { exact: false });
  let rec = await students();
  expect(rec.exists).toBe(true);
  expect(rec.student.gender).toBe('female');
  expect(rec.student.avatarId).toBe('purple');

  // Complete a level via the game context -> must autosave to the server
  const { useGame } = await import('../src/contexts/GameContext');
  let ctx: any;
  function Probe() { ctx = useGame(); return null; }
  const { App } = await import('../src/App');
  cleanup();
  // re-render the app with a probe sharing the provider
  const { GameProvider } = await import('../src/contexts/GameContext');
  const { ScreenRouter } = await import('../src/components/ScreenRouter');
  render(<GameProvider><Probe /><ScreenRouter /></GameProvider>);
  // refresh restores student from server (remembered username)
  await waitFor(() => expect(ctx.playerName).toBe('Jescel'), { timeout: 5000 });
  ctx.go({name:'shop',tab:'costumes'});
  await user.click(await screen.findByRole('tab',{name:'Hair'}));
  const hairPreview = screen.getByRole('button',{name:'Chestnut side sweep preview'});
  await user.click(hairPreview);
  expect(ctx.equipped.hair).toBe('hair-auto');
  const hairCard = hairPreview.closest('article')!;
  await user.click(within(hairCard).getByRole('button',{name:'Buy'}));
  expect(ctx.coins).toBe(220);
  await user.click(within(hairCard).getByRole('button',{name:'Equip'}));
  expect(ctx.equipped.hair).toBe('hair-chestnut-crop');
  await user.click(screen.getByRole('tab',{name:'Shoes'}));
  const shoesCard = screen.getByRole('button',{name:'Coral sneakers preview'}).closest('article')!;
  await user.click(within(shoesCard).getByRole('button',{name:'Buy'}));
  await user.click(within(shoesCard).getByRole('button',{name:'Equip'}));
  expect(ctx.coins).toBe(160);
  await waitFor(async()=>{const r=await students();expect(r.student.equipped.hair).toBe('hair-chestnut-crop');expect(r.student.equipped.shoes).toBe('shoes-coral-sneakers');}, {timeout:4000});
  ctx.go({name:'home'});
  await screen.findByText('Jescel',{exact:false});
  ctx.recordLevel('home:easy:100', 3);
  ctx.recordScore('home:easy:100', 3);
  await waitFor(async () => { rec = await students(); expect(rec.student.progress['home:easy:100']).toBe(3); expect(rec.student.scores['home:easy:100']).toBe(3); }, { timeout: 4000 });

  // Logout
  await user.click(await screen.findByRole('button', { name: /log ?out/i }));
  const buttons = await screen.findAllByRole('button', { name: /log ?out/i });
  await user.click(buttons[buttons.length - 1]);
  await screen.findByRole('button', { name: /^student$/i });
  expect(screen.queryByRole('button', { name: /teacher/i })).toBeNull();
  expect(localStorage.getItem('stepforger-student-name')).toBeNull();

  // Re-enter same username => straight to Home with saved progress, no avatar step
  await user.click(screen.getByRole('button', { name: /student/i }));
  await user.type(await screen.findByLabelText(/student name/i), 'Jescel');
  await user.click(screen.getByRole('button', { name: /continue/i }));
  await waitFor(() => expect(ctx.progress['home:easy:100']).toBe(3), { timeout: 5000 });
  expect(ctx.avatarId).toBe('purple');
  expect(ctx.equipped.hair).toBe('hair-chestnut-crop');
  expect(ctx.equipped.shoes).toBe('shoes-coral-sneakers');
  expect(ctx.screen.name).toBe('home');
  expect(screen.queryByRole('button', { name: /^female$/i })).toBeNull();

  // Only one Jescel in DB
  const { execFileSync } = await import('node:child_process');
  const count = execFileSync('node', ['-e', `const {DatabaseSync}=require('node:sqlite');console.log(new DatabaseSync('${DB}').prepare("SELECT count(*) c FROM students WHERE username='Jescel'").get().c)`], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  expect(count).toBe('1');

  // Student-only welcome after logout.
  await user.click(await screen.findByRole('button', { name: /log ?out/i }));
  const b2 = await screen.findAllByRole('button', { name: /log ?out/i });
  await user.click(b2[b2.length - 1]);
  await screen.findByRole('button', { name: /^student$/i });
  expect(screen.queryByRole('button', { name: /teacher/i })).toBeNull();
}, 60000);
