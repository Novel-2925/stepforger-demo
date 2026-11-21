import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type {
  ConsumableKind,
  CharacterSet,
  Consumable,
  Equipped,
  Gender,
  AvatarId,
  LevelScores,
  ShopItem,
  Mode,
  Progress,
  Screen,
  Settings,
  StationId } from
'../types/game';
import { DEFAULT_EQUIPPED, DEFAULT_OWNED, characterSets, consumables, getItem } from '../data/shop';
import {
  format,
  localizeConsumable,
  localizeItem,
  localizeSet,
  translations,
  TranslateVars,
  TranslationKey } from
'../data/translations';
import { applyRegen, MAX_ENERGY, REGEN_MS } from '../utils/energy';
import { difficultyUnlocked, challengeKey, hasUnanswered, masteryScore, attemptScore, type Attempt, type Attempts } from '../utils/challenges';
import { isStationUnlocked } from '../utils/levels';
import { stations } from '../data/stations';
import { ENERGY_COST } from '../utils/levels';
import { getSetCost } from '../utils/avatar';
import { playSfx, Sfx } from '../utils/sound';
import { createStudent, enterStudent, forgetStudent, getRememberedStudent, rememberStudent, saveStudent, type StudentRecord, type StudentSnapshot } from '../lib/api';

interface SaveData {
  storySeen: string[];
  guideCompleted: boolean;
  answeredQuestionIds: string[];
  attempts: Attempts;
  coins: number;
  energy: number;
  energyUpdatedAt: number;
  hints: number;
  heartBoosts: number;
  owned: string[];
  equipped: Equipped;
  progress: Progress;
  scores: LevelScores;
  settings: Settings;
  gender: Gender | null;
  avatarId: AvatarId;
  playerName: string | null;
}

interface GameContextValue extends SaveData {
  completeStory: (sceneId: string) => void;
  completeGuide: () => void;
  saveAttempt: (attempt: Attempt) => void;
  cloudReady: boolean;
  cloudLinked: boolean;
  setGender: (gender: Gender) => void;
  setPlayerName: (name: string) => void;
  /** Username-only login. Returns true if an existing profile was loaded (and the student sent to Home). */
  loginStudent: (name: string) => Promise<boolean>;
  completeStudentProfile: (name: string, gender: Gender, avatarId: AvatarId) => Promise<void>;
  logoutStudent: () => Promise<void>;
  setAvatarId: (avatarId: AvatarId) => void;
  editingProfile: boolean;
  editProfile: () => void;
  finishProfile: () => void;
  screen: Screen;
  go: (screen: Screen) => void;
  nextEnergyInMs: number | null;
  startLevel: (stationId: StationId, mode: Mode, index: number, useBoost: boolean) => boolean;
  awardCoins: (amount: number) => void;
  recordLevel: (key: string, stars: number) => void;
  recordScore: (key: string, score: number) => void;
  buyItem: (id: string) => void;
  buySet: (setId: string) => void;
  buyConsumable: (kind: ConsumableKind) => void;
  equip: (id: string) => void;
  equipSet: (setId: string) => void;
  consumeHint: () => boolean;
  updateSettings: (patch: Partial<Settings>) => void;
  t: (key: TranslationKey, vars?: TranslateVars) => string;
  itemName: (item: ShopItem) => string;
  setText: (set: CharacterSet) => {name: string;tagline: string;};
  productText: (product: Consumable) => {name: string;description: string;};
  sfx: (name: Sfx, tile?: number) => void;
}

const SAVE_KEY = 'stepforge-save-v1'; // settings only; student progress lives in the shared server database

const DEFAULT_SETTINGS: Settings = {
  language: 'en',
  sound: true,
  soundVolume: 0.7,
  music: true,
  musicVolume: 0.3,
  quality: 'high'
};

function freshSave(): SaveData {
  return {
    storySeen: [],
    guideCompleted: false,
    answeredQuestionIds: [],
    attempts: {},
    coins: 300,
    energy: MAX_ENERGY,
    energyUpdatedAt: Date.now(),
    hints: 2,
    heartBoosts: 0,
    owned: DEFAULT_OWNED,
    equipped: DEFAULT_EQUIPPED,
    progress: {},
    scores: {},
    settings: DEFAULT_SETTINGS,
    gender: null,
    avatarId: 'blue',
    playerName: null
  };
}

function loadSave(): SaveData {
  // Only device preferences (language, sound...) are read from the browser. Student data comes from the server.
  const base = freshSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return { ...base, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } };
  } catch {
    return base;
  }
}

function fromRecord(record: StudentRecord, settings: Settings): SaveData {
  const base = freshSave();
  const merged: SaveData = {
    ...base,
    settings,
    playerName: record.displayName,
    gender: record.gender,
    avatarId: record.avatarId,
    equipped: { ...base.equipped, ...record.equipped },
    coins: record.coins,
    energy: record.energy,
    energyUpdatedAt: record.energyUpdatedAt,
    hints: record.hints,
    heartBoosts: record.heartBoosts,
    owned: [...new Set([...(record.owned.length ? record.owned : base.owned), 'hair-auto', 'shoes-white'])],
    attempts: record.attempts ?? {},
    guideCompleted: record.guideCompleted ?? false,
    storySeen: record.storySeen ?? [],
    answeredQuestionIds: record.answeredQuestionIds ?? [],
    progress: record.progress,
    scores: record.scores
  };
  const regen = applyRegen(merged.energy, merged.energyUpdatedAt, Date.now());
  return regen ? { ...merged, ...regen } : merged;
}

function toSnapshot(s: SaveData): StudentSnapshot | null {
  if (!s.playerName || !s.gender) return null;
  return {
    displayName: s.playerName, gender: s.gender, avatarId: s.avatarId, equipped: s.equipped, coins: s.coins,
    energy: s.energy, energyUpdatedAt: s.energyUpdatedAt, hints: s.hints, heartBoosts: s.heartBoosts,
    owned: s.owned, attempts: s.attempts, progress: s.progress, scores: s.scores,
    guideCompleted: s.guideCompleted, answeredQuestionIds: s.answeredQuestionIds, storySeen: s.storySeen
  };
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: {children: React.ReactNode;}) {
  const [save, setSave] = useState<SaveData>(loadSave);
  const [screen, setScreen] = useState<Screen>({ name: 'welcome' });
  const [now, setNow] = useState(Date.now());
  const [editingProfile, setEditingProfile] = useState(false);
  const [activeStudent, setActiveStudent] = useState<string | null>(null);
  const [readyToPersist, setReadyToPersist] = useState(false);
  const syncFailureShown = useRef(false);
  const latestSave = useRef(save);
  latestSave.current = save;
  // Only autosave after the student's server data has been loaded, so a stale state can never overwrite it.
  const loadedFromServer = useRef(false);

  // Restore the previous student after a refresh by reloading their profile from the server.
  useEffect(() => {
    let cancelled = false;
    const remembered = getRememberedStudent();
    if (!remembered) { setReadyToPersist(true); return; }
    void enterStudent(remembered).then((res) => {
      if (cancelled) return;
      if (res.exists) {
        loadedFromServer.current = true;
        setSave((current) => fromRecord(res.student, current.settings));
        setActiveStudent(res.student.displayName);
        setScreen((cur) => (cur.name === 'welcome' ? { name: 'home' } : cur));
      } else forgetStudent();
    }).catch((error: unknown) => {
      if (!cancelled) toast.error(error instanceof Error ? error.message : 'Could not restore student progress.');
    }).finally(() => { if (!cancelled) setReadyToPersist(true); });
    return () => { cancelled = true; };
  }, []);

  // Device-only preferences.
  useEffect(() => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ settings: save.settings }));
    } catch { /* settings just won't persist */ }
  }, [save.settings]);

  // Autosave to the shared database whenever progress, scores, stars, coins, avatar etc. change.
  useEffect(() => {
    if (!readyToPersist || !activeStudent || !loadedFromServer.current) return;
    const snapshot = toSnapshot(save);
    if (!snapshot) return;
    const id = window.setTimeout(() => {
      void saveStudent(snapshot).then(() => { syncFailureShown.current = false; }).catch((error: unknown) => {
        if (!syncFailureShown.current) {
          toast.error(error instanceof Error ? `Progress sync failed: ${error.message}` : 'Progress sync failed.');
          syncFailureShown.current = true;
        }
      });
    }, 400);
    return () => window.clearTimeout(id);
  }, [activeStudent, readyToPersist, save]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const n = Date.now();
      setNow(n);
      setSave((s) => {
        const r = applyRegen(s.energy, s.energyUpdatedAt, n);
        return r ? { ...s, ...r } : s;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const sfx = useCallback(
    (name: Sfx, tile?: number) => {
      if (save.settings.sound) playSfx(name, save.settings.soundVolume, tile);
    },
    [save.settings.sound, save.settings.soundVolume]
  );

  const t = useCallback(
    (key: TranslationKey, vars?: TranslateVars) =>
    format(translations[save.settings.language][key] ?? translations.en[key], vars),
    [save.settings.language]
  );

  const go = useCallback((next: Screen) => {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }, []);

  const spend = (price: number, apply: (s: SaveData) => SaveData, message: string, allowed: (s: SaveData) => boolean = () => true): boolean => {
    if (save.coins < price) {
      toast.error(t('notEnoughCoins', { n: (price - save.coins).toLocaleString() }));
      sfx('wrong');
      return false;
    }
    setSave((s) => s.coins < price || !allowed(s) ? s : apply({ ...s, coins: s.coins - price }));
    toast.success(message);
    sfx('coin');
    return true;
  };

  const value: GameContextValue = {
    ...save,
    completeStory: (sceneId) => setSave(s => ({ ...s, storySeen: [...new Set([...s.storySeen, sceneId])] })),
    completeGuide: () => setSave(s => ({ ...s, guideCompleted: true })),
    saveAttempt: (attempt) => setSave(s => {
      const key = challengeKey(attempt.stationId, attempt.mode);
      const prior = s.attempts[key];
      if (prior?.id === attempt.id && prior.finished) return s;
      const score = masteryScore(attempt);
      return { ...s, attempts: { ...s.attempts, [key]: attempt },
        answeredQuestionIds: [...new Set([...s.answeredQuestionIds, ...attempt.answers.map(a => a.questionId)])],
        ...(attempt.finished ? {
          progress: { ...s.progress, [key]: Math.max(s.progress[key] ?? 0, score) },
          scores: { ...s.scores, [key]: Math.max(s.scores[key] ?? 0, score) },
          coins: s.coins + attemptScore(attempt) * 10
        } : {}) };
    }),
    cloudReady: readyToPersist,
    cloudLinked: activeStudent !== null,
    setGender: (gender) => setSave((s) => ({ ...s, gender })),
    setAvatarId: (avatarId) => setSave((s) => ({ ...s, avatarId })),
    editingProfile,
    editProfile: () => {
      setEditingProfile(true);
      go({ name: 'studentSetup' });
    },
    finishProfile: () => {
      setEditingProfile(false);
      go({ name: 'home' });
    },
    setPlayerName: (name) => {
      const clean = name.trim().slice(0, 14);
      if (!clean) return;
      setSave((s) => ({ ...s, playerName: clean }));
    },
    loginStudent: async (name) => {
      const clean = name.trim().slice(0, 14);
      if (!clean) throw new Error('Enter a student name to continue.');
      const res = await enterStudent(clean);
      if (!res.exists) return false;
      loadedFromServer.current = true;
      rememberStudent(res.student.displayName);
      setSave((current) => fromRecord(res.student, current.settings));
      setActiveStudent(res.student.displayName);
      setEditingProfile(false);
      go({ name: 'home' });
      return true;
    },
    completeStudentProfile: async (name, gender, avatarId) => {
      const clean = name.trim().slice(0, 14);
      if (!clean) throw new Error('Enter a student name to continue.');
      if (editingProfile && activeStudent) {
        // Editing an existing profile: update gender/avatar on the server.
        const nextSave = { ...save, gender, avatarId };
        const snapshot = toSnapshot(nextSave);
        if (snapshot) await saveStudent(snapshot);
        setSave(nextSave);
        setEditingProfile(false);
        go({ name: 'home' });
        return;
      }
      const { displayName: _n, gender: _g, avatarId: _a, ...data } = toSnapshot({ ...freshSave(), playerName: clean, gender, avatarId, settings: save.settings })!;
      const record = await createStudent(clean, gender, avatarId, data);
      loadedFromServer.current = true;
      rememberStudent(record.displayName);
      setSave((current) => fromRecord(record, current.settings));
      setActiveStudent(record.displayName);
      setEditingProfile(false);
      go({ name: 'home' });
    },
    logoutStudent: async () => {
      // Flush the latest progress before leaving so nothing is lost.
      const snapshot = toSnapshot(latestSave.current);
      if (snapshot && activeStudent) await saveStudent(snapshot).catch(() => undefined);
      forgetStudent();
      loadedFromServer.current = false;
      setActiveStudent(null);
      setEditingProfile(false);
      setSave((current) => ({ ...freshSave(), settings: current.settings }));
      go({ name: 'welcome' });
    },
    screen,
    go,
    nextEnergyInMs: save.energy < MAX_ENERGY ? Math.max(0, REGEN_MS - (now - save.energyUpdatedAt)) : null,
    startLevel: (stationId, mode, index, useBoost) => {
      if (!difficultyUnlocked(save.progress, stationId, mode) || !isStationUnlocked(save.progress, stations.findIndex(s => s.id === stationId))) return false;
      if (save.attempts[challengeKey(stationId, mode)] && !save.attempts[challengeKey(stationId, mode)].finished) {
        go({ name: 'level', stationId, mode, index: 0, boost: false, runId: Date.now() }); return true;
      }
      if (!hasUnanswered(stationId, mode, save.answeredQuestionIds)) {
        toast.info('You have answered every available question in this mode. Your progress is saved.');
        return false;
      }
      if (save.energy < ENERGY_COST) {
        toast.error(t('needEnergy', { n: ENERGY_COST }));
        sfx('wrong');
        return false;
      }
      const boost = useBoost && save.heartBoosts > 0;
      setSave((s) => ({
        ...s,
        energy: s.energy - ENERGY_COST,
        energyUpdatedAt: s.energy >= MAX_ENERGY ? Date.now() : s.energyUpdatedAt,
        heartBoosts: boost ? s.heartBoosts - 1 : s.heartBoosts
      }));
      go({ name: 'level', stationId, mode, index, boost, runId: Date.now() });
      return true;
    },
    awardCoins: (amount) => setSave((s) => ({ ...s, coins: s.coins + amount })),
    recordLevel: (key, stars) =>
    setSave((s) => ({ ...s, progress: { ...s.progress, [key]: Math.max(s.progress[key] ?? 0, stars) } })),
    recordScore: (key, score) =>
    setSave((s) => ({ ...s, scores: { ...s.scores, [key]: Math.max(s.scores[key] ?? 0, score) } })),
    buyItem: (id) => {
      const item = getItem(id);
      if (!item || save.owned.includes(id)) return;
      spend(
        item.price,
        (s) => ({ ...s, owned: [...s.owned, id] }),
        t('itemUnlocked', { name: localizeItem(item, save.settings.language) }),
        (s) => !s.owned.includes(id)
      );
    },
    buySet: (setId) => {
      const set = characterSets.find((c) => c.id === setId);
      if (!set) return;
      const cost = getSetCost(set, save.owned);
      if (cost === 0) return;
      spend(
        cost,
        (s) => ({ ...s, owned: Array.from(new Set([...s.owned, ...set.partIds])) }),
        t('setUnlocked', { name: localizeSet(set, save.settings.language).name })
      );
    },
    buyConsumable: (kind) => {
      const product = consumables.find((c) => c.kind === kind);
      if (!product) return;
      spend(
        product.price,
        (s) => {
          if (kind === 'hint') return { ...s, hints: s.hints + product.amount };
          if (kind === 'energy') return { ...s, energy: s.energy + product.amount };
          return { ...s, heartBoosts: s.heartBoosts + product.amount };
        },
        kind === 'energy' ?
        t('energyAdded', { n: product.amount }) :
        t('itemAdded', { name: localizeConsumable(product, save.settings.language).name })
      );
    },
    equip: (id) => {
      const item = getItem(id);
      if (!item || !save.owned.includes(id)) return;
      sfx('click');
      setSave((s) => ({ ...s, equipped: { ...s.equipped, [item.slot]: id } }));
    },
    equipSet: (setId) => {
      const set = characterSets.find((c) => c.id === setId);
      if (!set) return;
      sfx('click');
      setSave((s) => {
        const equipped = { ...s.equipped };
        set.partIds.forEach((pid) => {
          const item = getItem(pid);
          if (item && s.owned.includes(pid)) equipped[item.slot] = pid;
        });
        return { ...s, equipped };
      });
    },
    consumeHint: () => {
      if (save.hints < 1) {
        toast.error(t('noHints'));
        return false;
      }
      setSave((s) => ({ ...s, hints: s.hints - 1 }));
      return true;
    },
    updateSettings: (patch) => setSave((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    t,
    itemName: (item) => localizeItem(item, save.settings.language),
    setText: (set) => localizeSet(set, save.settings.language),
    productText: (product) => localizeConsumable(product, save.settings.language),
    sfx
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
