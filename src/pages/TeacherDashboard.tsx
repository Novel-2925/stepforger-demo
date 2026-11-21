import { useCallback, useEffect, useState } from 'react';
import { BlockAvatar } from '../components/BlockAvatar';
import { BlockButton } from '../components/BlockButton';
import { ScreenShell } from '../components/ScreenShell';
import { useGame } from '../contexts/GameContext';
import { loadStudents, loadStudent, createStudentAccessCode, logoutTeacher, restoreTeacherSession, teacherName, type StudentRecord } from '../lib/api';
import { lookForGender } from '../utils/avatar';
import { stations } from '../data/stations';
import scenery from '../../assets/graphics/village_background.png';

const date = (value?: string | null) => value ? new Date(value.replace(' ', 'T') + 'Z').toLocaleString() : 'No gameplay recorded';
function Avatar({student}: {student: StudentRecord}) { return <BlockAvatar look={lookForGender(student.equipped, student.gender, student.avatarId)} size={4} label={`${student.displayName} avatar`} />; }
function Bar({value}: {value: number}) { return <div><span>{value}%</span><div className="mt-1 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-emerald-300" style={{width: `${value}%`}} /></div></div>; }
export function TeacherDashboard() {
  const {go} = useGame();
  const [students, setStudents] = useState<StudentRecord[]>([]), [search, setSearch] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [name, setName] = useState(''), [sort, setSort] = useState('name'), [section, setSection] = useState('Dashboard');
  const [selected, setSelected] = useState<StudentRecord | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setBusy(true);
    try { if (!await restoreTeacherSession()) { go({name:'teacherAuth'}); return; }
      const [rows, username] = await Promise.all([loadStudents(), teacherName()]); setStudents(rows); setName(username); setError('');
      setSelected(current => current ? rows.find(s => s.id === current.id) ?? null : null);
    } catch(e) {setError(e instanceof Error ? e.message : 'Could not load students.');}
    finally {setBusy(false);}
  }, [go]);
  useEffect(() => {void refresh(); const timer = window.setInterval(() => void refresh(), 15000); return () => clearInterval(timer);}, [refresh]);
  const signOut = async () => { await logoutTeacher(); go({name:'welcome'}); };
  const details = async (id: number) => {try {setSelected(await loadStudent(id)); setSection('Student Progress');} catch(e) {setError(String(e));}};
  const matches = students.filter(s => s.displayName.toLowerCase().includes(search.trim().toLowerCase())).sort((a,b) => sort === 'stars' ? b.metrics.stars-a.metrics.stars : sort === 'progress' ? b.metrics.overallProgress-a.metrics.overallProgress : a.displayName.localeCompare(b.displayName));
  const summary = [['Total Students', students.length], ['Active Students', students.filter(s => s.metrics.active).length], ['Total Stars Earned', students.reduce((n,s) => n+s.metrics.stars, 0)], ['Average Student Progress', `${students.length ? Math.round(students.reduce((n,s) => n+s.metrics.overallProgress,0)/students.length) : 0}%`]];
  return <div className="teacher-world" style={{backgroundImage:`url(${scenery})`}}><ScreenShell hideHud hideSettingsButton title="Teacher Portal" onBack={() => go({name:'welcome'})}>
    <main className="teacher-portal mx-auto max-w-7xl space-y-5 px-4 pb-10">
      <header className="teacher-glass p-5"><h1 className="teacher-heading text-2xl">STEPFORGER Teacher Dashboard</h1><p>Teacher: {name}</p><nav className="mt-4 flex flex-wrap gap-3" aria-label="Teacher navigation">{['Dashboard','Students','Student Progress'].map(s => <BlockButton key={s} size="sm" variant={section===s?'blue':'dark'} onClick={() => {setSection(s); if(s!=='Student Progress') setSelected(null);}}>{s}</BlockButton>)}<BlockButton size="sm" variant="red" onClick={() => void signOut()}>Sign out</BlockButton><BlockButton size="sm" variant="blue" disabled={busy} onClick={() => void refresh()}>Refresh</BlockButton></nav></header>
      {error && <div className="teacher-glass p-4" role="alert">{error}<BlockButton size="sm" onClick={() => void refresh()}>Retry</BlockButton></div>}
      {section==='Dashboard' && <><section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{summary.map(([label,value]) => <article key={label} className="teacher-glass p-5"><h2 className="text-sm text-blue-100">{label}</h2><strong className="text-3xl text-amber-200">{value}</strong></article>)}</section><p className="teacher-glass p-3 text-sm">Active means a saved gameplay attempt within the last 7 days. Completion means earning at least 3/5 stars in a difficulty; there are 15 station difficulties.</p></>}
      {section==='Student Progress' && selected ? <section className="teacher-glass space-y-5 p-5">
        <div className="flex flex-wrap items-center gap-4"><Avatar student={selected}/><div><h2 className="teacher-heading text-xl">{selected.displayName} ({selected.profileCode})</h2><p>Joined: {date(selected.createdAt)}</p><p>Last activity: {date(selected.lastActivity)}</p></div></div>
        <p>{selected.coins} coins | {selected.energy}/50 energy | {selected.metrics.stars} stars</p>
        <p>Questions answered: {selected.metrics.questionsAnswered} | Correct: {selected.metrics.correct} | Incorrect: {selected.metrics.incorrect}</p><Bar value={selected.metrics.overallProgress}/><p className="text-xs text-blue-100">{selected.metrics.historyNote}</p>
        {['easy','normal','hard'].map(mode => <section key={mode}><h3 className="teacher-heading mb-3 text-lg">{mode==='normal'?'Medium':mode==='easy'?'Easy':'Hard'}</h3><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{selected.metrics.difficulties.filter(d=>d.mode===mode).map(d=><article key={d.stationId} className="rounded-xl border border-white/25 p-4"><h4 className="font-bold text-amber-200">{stations.find(s=>s.id===d.stationId)?.name}</h4><p>{d.status}</p><p aria-label={`${d.stars} stars`} className="text-xl text-amber-200">{'\u2605'.repeat(d.stars)}{'\u2606'.repeat(5-d.stars)}</p><p>Best score: {d.bestScore===null?'No score':`${d.bestScore}/5`}</p><p>Answered: {d.questionsAnswered} | Correct: {d.correct}</p><p>Incorrect: {d.incorrect} | Finished attempts: {d.completedAttempts}</p></article>)}</div></section>)}
        {Object.keys(selected.progress).some(k=>!k.endsWith(':100')) && <details><summary>Previous version progress</summary>{Object.entries(selected.progress).filter(([k])=>!k.endsWith(':100')).map(([key,value])=><p key={key}>{key}: {value} stars; score {selected.scores[key]??0}</p>)}</details>}
        <div className="space-y-3"><BlockButton variant="blue" onClick={()=>{if(window.confirm('Replace the student device credentials? Share the new code only with this student.')) void createStudentAccessCode(selected.id).then(setAccessCode).catch(e=>setError(String(e)));}}>Create profile access code</BlockButton>{accessCode && <p className="break-all rounded-xl bg-slate-900 p-3" role="status">Profile access code (keep private): <code>{accessCode}</code></p>}</div>
        <BlockButton variant="blue" onClick={()=>{setAccessCode('');setSelected(null);setSection('Students');}}>Back to students</BlockButton>
      </section> : <section className="teacher-glass space-y-4 p-5"><h2 className="teacher-heading text-xl">Students</h2><div className="flex flex-wrap gap-3"><label className="flex-1">Search students<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Enter student name" className="mt-1 block w-full rounded-xl border border-white/40 bg-slate-900/70 p-3 text-white"/></label><button onClick={()=>setSearch('')} className="self-end rounded-xl bg-blue-700 px-4 py-3">Clear search</button><label>Sort students<select value={sort} onChange={e=>setSort(e.target.value)} className="mt-1 block rounded-xl border border-white/30 bg-slate-900 p-3"><option value="name">Name</option><option value="stars">Stars</option><option value="progress">Overall progress</option></select></label></div>
        {!matches.length ? <p role="status">{search.trim()?'No students match this username.':busy?'Loading student progress...':'No students have joined yet. New profiles appear automatically.'}</p> : <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm"><thead><tr>{['Student Name','Avatar','Stars','Coins','Energy','Easy','Medium','Hard','Overall Progress','Last Activity','Action'].map(label=><th key={label} className="whitespace-nowrap p-3 text-emerald-200">{label}</th>)}</tr></thead><tbody>{matches.map(s=><tr key={s.id} className="border-t border-white/20"><td className="p-3"><strong>{s.displayName}</strong><small className="block">{s.profileCode}</small></td><td className="p-3"><Avatar student={s}/></td><td className="p-3">{s.metrics.stars}</td><td className="p-3">{s.coins}</td><td className="p-3">{s.energy}/50</td>{['easy','normal','hard'].map(m=><td key={m} className="p-3">{s.metrics.difficulties.filter(d=>d.mode===m&&d.status==='completed').length}/5</td>)}<td className="min-w-28 p-3"><Bar value={s.metrics.overallProgress}/></td><td className="p-3">{date(s.lastActivity)}</td><td className="p-3"><BlockButton size="sm" variant="blue" onClick={()=>void details(s.id)}>View Details</BlockButton></td></tr>)}</tbody></table></div>}
      </section>}
    </main>
  </ScreenShell></div>;
}
