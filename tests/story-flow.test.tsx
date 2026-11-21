// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { StoryDialogue, storyScenes } from '../src/components/StoryDialogue';
import { WorldMap } from '../src/pages/WorldMap';
import { Station } from '../src/pages/Station';
import { HelpModal } from '../src/components/HelpModal';
import { DEFAULT_EQUIPPED } from '../src/data/shop';
import { stations } from '../src/data/stations';
import { challengeKey } from '../src/utils/challenges';
import { MODES, isStationUnlocked } from '../src/utils/levels';
import tutorials from '../assets/tutorials.json';

const state = vi.hoisted(() => ({
  storySeen: [] as string[], completeStory: vi.fn(), completeGuide: vi.fn(),
  playerName:'Mia', gender:'female' as const, avatarId:'purple' as const,
  equipped: {} as typeof DEFAULT_EQUIPPED, settings:{language:'en', readAloud:true},
  progress:{} as Record<string,number>, attempts:{}, go:vi.fn(), startLevel:vi.fn(), t:(s:string)=>s,
}));
vi.mock('../src/contexts/GameContext',()=>({useGame:()=>state}));
vi.mock('../src/components/ResourceHud',()=>({ResourceHud:()=>null}));
beforeEach(()=>{
  state.storySeen=[]; state.progress={}; state.settings.language='en'; state.equipped={...DEFAULT_EQUIPPED};
  state.completeStory.mockReset(); state.completeGuide.mockReset(); state.go.mockClear(); state.startLevel.mockClear();
  state.completeStory.mockImplementation((id:string)=>{state.storySeen=[...new Set([...state.storySeen,id])];});
});
afterEach(cleanup);
const advance=()=>fireEvent.click(screen.getByRole('button',{name:/^(Next|Say this|Susunod|Sabihin ito)$/}));

test('map conversation shows equipped avatar, one turn, live language and wardrobe updates, then visits Home',()=>{
  const view=render(<WorldMap/>);
  const turns=storyScenes['world:intro'].turns;
  expect(screen.getByAltText('Forge')).toBeTruthy();
  expect(screen.getByRole('img',{name:'Your avatar'})).toBeTruthy();
  expect(screen.getByText(turns[0].en)).toBeTruthy();
  expect(screen.queryByText(turns[1].en)).toBeNull();
  advance();
  const avatarBefore=screen.getByRole('img',{name:'Your avatar'}).innerHTML;
  state.settings.language='fil'; state.equipped={...state.equipped, shirt:'shirt-barong',hat:'hat-cap-red'};
  view.rerender(<WorldMap/>);
  expect(screen.getByRole('img',{name:'Iyong avatar'}).innerHTML).not.toBe(avatarBefore);
  expect(screen.getByText(turns[1].fil)).toBeTruthy();
  expect(screen.queryByText(turns[0].fil)).toBeNull();
  for(let i=1;i<turns.length-1;i++) advance();
  fireEvent.click(screen.getByRole('button',{name:'Pumunta sa Bahay'}));
  expect(state.storySeen).toContain('world:intro');
  expect(state.go).toHaveBeenCalledWith({name:'station',stationId:'home'});
  expect(state.progress).toEqual({});
  cleanup(); render(<WorldMap/>);
  expect(screen.queryByRole('region',{name:'Kuwento'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Ulitin ang kuwento'}));
  expect(screen.getByText(turns[0].fil)).toBeTruthy();
  expect(isStationUnlocked(state.progress,1)).toBe(false);
});

for(const station of stations) test(`${station.id} has unscored scenario, all source mode discussions and correct completion transition`,()=>{
  const view=render(<Station stationId={station.id}/>);
  const scene=storyScenes[`${station.id}:intro`];
  for(let i=0;i<scene.turns.length;i++) {
    expect(screen.getByText(scene.turns[i].en)).toBeTruthy();
    if(i+1<scene.turns.length) advance();
    else fireEvent.click(screen.getByRole('button',{name:'Continue',exact:true}));
  }
  view.rerender(<Station stationId={station.id}/>);
  expect(screen.getByText('Choose your adventure')).toBeTruthy();
  expect(state.progress).toEqual({});
  for(const mode of MODES) {
    const turn=storyScenes[`${station.id}:mode:${mode}`].turns[0];
    expect(turn.en).toBe(tutorials[station.id].modes[mode]);
    expect(turn.fil).toBe(tutorials[station.id].tagalog.modes[mode]);
    state.progress[challengeKey(station.id,mode)]=3;
  }
  view.rerender(<Station stationId={station.id}/>);
  const end=storyScenes[`${station.id}:completion`];
  for(let i=0;i<end.turns.length;i++) {
    expect(screen.getByText(end.turns[i].en)).toBeTruthy();
    if(i+1<end.turns.length) advance();
    else fireEvent.click(screen.getByRole('button',{name:'Continue',exact:true}));
  }
  expect(state.storySeen).toContain(`${station.id}:completion`);
  expect(state.go).toHaveBeenCalledWith({name:'map'});
  expect(Object.values(state.progress)).toEqual([3,3,3]);
});

test('speech reads only the current turn in the selected language',()=>{
  const speak=vi.fn();
  vi.stubGlobal('SpeechSynthesisUtterance',class {text:string; lang=''; constructor(text:string){this.text=text;}});
  vi.stubGlobal('speechSynthesis',{speak,cancel:vi.fn(),getVoices:()=>[{lang:'fil-PH'},{lang:'en-US'}]});
  const view=render(<StoryDialogue sceneId="world:intro" onComplete={()=>{}}/>);
  fireEvent.click(screen.getByRole('button',{name:'Read Aloud',exact:true}));
  expect(speak.mock.calls[0][0].text).toContain(storyScenes['world:intro'].turns[0].en);
  expect(speak.mock.calls[0][0].lang).toBe('en-US');
  advance(); state.settings.language='fil';
  view.rerender(<StoryDialogue sceneId="world:intro" onComplete={()=>{}}/>);
  fireEvent.click(screen.getByRole('button',{name:'Basahin',exact:true}));
  expect(speak.mock.calls[1][0].text).toContain(storyScenes['world:intro'].turns[1].fil);
  expect(speak.mock.calls[1][0].lang).toBe('fil-PH');
  cleanup(); vi.unstubAllGlobals();
});

test('worked tutorial remains available in Help without opening station gameplay',()=>{
  render(<HelpModal open onClose={()=>{}}/>);
  fireEvent.click(screen.getByRole('button',{name:'Practice with Forge'}));
  expect(screen.getByRole('heading',{name:'Forge tutorial · Step 1/8'})).toBeTruthy();
  expect(state.go).not.toHaveBeenCalled();
  expect(state.progress).toEqual({});
});
