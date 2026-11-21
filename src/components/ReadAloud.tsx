import { useEffect, useRef, useState } from 'react';
import { useGame } from '../contexts/GameContext';
export function ReadAloud({ text }: { text: string }) {
  const { settings } = useGame(), fil = settings.language === 'fil';
  const [status, setStatus] = useState<'idle'|'playing'|'paused'>('idle');
  const [message, setMessage] = useState('');
  const session = useRef(0);
  const supported = typeof window !== 'undefined' && typeof window.speechSynthesis?.speak === 'function' && typeof SpeechSynthesisUtterance !== 'undefined';
  const enabled = settings.readAloud !== false;
  useEffect(() => { setStatus('idle'); setMessage(''); return () => { session.current++; if (supported) window.speechSynthesis.cancel(); }; }, [text, fil, enabled, supported]);
  if (!enabled) return null;
  const play = (replay = false) => {
    if (!supported) return;
    const synth = window.speechSynthesis;
    if (!replay && status === 'paused') { synth.resume(); setStatus('playing'); return; }
    const id = ++session.current;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = fil ? 'fil-PH' : 'en-US'; utterance.rate = 1.0; utterance.pitch = 1.0;
    const voices = synth.getVoices();
    const preferred = voices.find(v => fil ? /^(fil|tl)(-|_)/i.test(v.lang) : /^en(-|_)/i.test(v.lang));
    const voice = preferred ?? voices.find(v => v.default) ?? voices[0];
    if (voice) { utterance.voice = voice; if (!preferred) utterance.lang = voice.lang; }
    setMessage(!preferred && fil ? 'Walang Filipino na boses. Gagamitin ang ibang boses ng device para sa parehong tekstong Tagalog.' : '');
    utterance.onend = () => { if(session.current === id) setStatus('idle'); };
    utterance.onerror = () => { if(session.current !== id) return; setStatus('idle'); setMessage(fil ? 'Hindi mabasa ang teksto. Suriin ang mga boses ng device.' : 'Speech unavailable. Check the voices installed on this device.'); };
    synth.speak(utterance); setStatus('playing');
  };
  return <div className="my-3 text-sm" role="group" aria-label={fil ? 'Basahin nang malakas' : 'Read Aloud'}>
    <div className="flex flex-wrap gap-2">{[[status === 'paused' ? (fil ? 'Ituloy' : 'Resume') : (fil ? 'Basahin' : 'Read Aloud'), () => play(), !supported || status === 'playing'], [fil ? 'I-pause' : 'Pause', () => { window.speechSynthesis.pause(); setStatus('paused'); }, !supported || status !== 'playing'], [fil ? 'Ulitin' : 'Replay', () => play(true), !supported]].map(([label, action, disabled]) => <button key={String(label)} type="button" className="rounded-lg border-2 border-ink bg-panelAlt px-3 py-2 font-bold disabled:opacity-40" disabled={Boolean(disabled)} onClick={action as () => void}>{String(label)}</button>)}</div>
    {!supported && <p role="status">{fil ? 'Hindi sinusuportahan ng browser ang pagbasa nang malakas.' : 'This browser does not support Read Aloud.'}</p>}{message && <p role="status">{message}</p>}
  </div>;
}
