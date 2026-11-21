// @vitest-environment jsdom
import React from 'react';
import { beforeEach, afterEach, test, expect, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { Wardrobe, slots, slotLabel } from '../src/components/Wardrobe';
import { ReadAloud } from '../src/components/ReadAloud';
import { StationTutorial } from '../src/components/StationTutorial';
import { DEFAULT_EQUIPPED, DEFAULT_OWNED, shopItems } from '../src/data/shop';
import { localizeItem } from '../src/data/translations';
import { stations } from '../src/data/stations';
import { lookForGender } from '../src/utils/avatar';

const state=vi.hoisted(()=>({settings:{language:'en',readAloud:true},equipped:{} as Record<string,string>,owned:[] as string[],gender:'female',avatarId:'purple',coins:300,playerName:'Learner',itemName:(i:any)=>i.name,t:(key:string,vars?:any)=>key==='preview'? `${vars.name} preview`:key,buyItem:vi.fn(),equip:vi.fn()}));
vi.mock('../src/contexts/GameContext',()=>({useGame:()=>state}));
beforeEach(()=>{state.settings={language:'en',readAloud:true};state.itemName=i=>i.name;state.equipped={...DEFAULT_EQUIPPED};state.owned=[...DEFAULT_OWNED];state.coins=300;state.buyItem.mockReset();state.equip.mockReset();});
afterEach(()=>{cleanup();vi.unstubAllGlobals();});

test('Tagalog speech keeps the displayed text with a fallback voice and stops on a language switch',()=>{
  class Utterance {lang='';rate=1;pitch=1;voice:any;onend:any;onerror:any;constructor(public text:string){}}
  const synth={speak:vi.fn(),cancel:vi.fn(),pause:vi.fn(),resume:vi.fn(),getVoices:()=>[{lang:'en-US',name:'Fallback',default:true}]};
  vi.stubGlobal('speechSynthesis',synth);vi.stubGlobal('SpeechSynthesisUtterance',Utterance);
  state.settings.language='fil';
  const tagalog='Ano ang kailangan nating hanapin sa problemang ito?';
  const view=render(<ReadAloud text={tagalog}/>);
  fireEvent.click(screen.getByRole('button',{name:'Basahin',exact:true}));
  expect(synth.speak.mock.calls[0][0].text).toBe(tagalog);
  expect(synth.speak.mock.calls[0][0].voice.name).toBe('Fallback');
  const before=synth.cancel.mock.calls.length;
  state.settings.language='en';view.rerender(<ReadAloud text="What are we trying to find in this story?"/>);
  expect(synth.cancel.mock.calls.length).toBeGreaterThan(before);
});

test('six categories contain only their own items and preview leaves saved equipment intact',()=>{
  render(<Wardrobe/>);
  for(const slot of slots){
    fireEvent.click(screen.getByRole('tab',{name:slotLabel(slot,false)}));
    const articles=document.querySelectorAll('article');
    expect(articles.length).toBe(shopItems.filter(i=>i.slot===slot).length);
    expect([...articles].every(a=>a.getAttribute('data-slot')===slot)).toBe(true);
    expect(articles.length).toBeGreaterThan(1);
  }
  fireEvent.click(screen.getByRole('tab',{name:'Hair'}));
  fireEvent.click(screen.getByRole('button',{name:'Chestnut long waves preview'}));
  expect(state.equipped.hair).toBe('hair-auto');
  expect(screen.getByRole('button',{name:'Chestnut long waves preview'}).getAttribute('aria-pressed')).toBe('true');
});
test('hair, shoes, face and clothing designs affect the appearance for both characters',()=>{
  for(const gender of ['male','female'] as const){
    const look=lookForGender({...DEFAULT_EQUIPPED,hair:'hair-honey-bun',shoes:'shoes-ocean-boots',face:'face-glasses',shirt:'shirt-mint-stripe'},gender,'purple');
    expect(look.hair).toBe('buns');expect(look.hairColor).toBe('#c68c42');expect(look.shoes).toBe('#368bc1');expect(look.shoeStyle).toBe('boots');expect(look.face).toBe('glasses');expect(look.shirtStyle).toBe('stripe');
  }
});
test('new inventory names and category labels are translated',()=>{
  state.settings.language='fil';state.itemName=i=>localizeItem(i,'fil');
  render(<Wardrobe/>);
  fireEvent.click(screen.getByRole('tab',{name:'Sapatos'}));
  expect(screen.getByText('Sapatos na koral')).toBeTruthy();
});
test('cannot buy an unaffordable item',()=>{
  state.coins=0;render(<Wardrobe/>);
  const card=screen.getByRole('button',{name:'Red Cap preview'}).closest('article')!;
  const button=card.querySelector('button:last-of-type') as HTMLButtonElement;
  expect(button.disabled).toBe(true);fireEvent.click(button);expect(state.buyItem).not.toHaveBeenCalled();
});
for(const station of stations) test(`${station.id} translates its source lesson and Continue controls`,()=>{
  const proceed=vi.fn();const view=render(<StationTutorial stationId={station.id} onContinue={proceed}/>);
  expect(screen.getByText(station.host)).toBeTruthy();expect(proceed).not.toHaveBeenCalled();
  const english=screen.getByRole('heading').textContent;
  state.settings.language='fil';view.rerender(<StationTutorial stationId={station.id} onContinue={proceed}/>);
  // The reviewed translations change content without replacing the station.
  expect(screen.getByRole('heading').textContent).not.toBe(english);
  fireEvent.click(screen.getByRole('button',{name:'Magpatuloy sa mga tanong'}));expect(proceed).toHaveBeenCalledOnce();
});
test('speech Play, Pause, Resume, Replay follow the selected language and stop on disposal',()=>{
  class Utterance {lang='';rate=1;voice:any;onend:any;onerror:any;constructor(public text:string){}}
  const synth={speak:vi.fn(),cancel:vi.fn(),pause:vi.fn(),resume:vi.fn(),getVoices:()=>[{lang:'en-US',name:'English'},{lang:'fil-PH',name:'Tagalog'}]};
  vi.stubGlobal('speechSynthesis',synth);vi.stubGlobal('SpeechSynthesisUtterance',Utterance);
  const view=render(<ReadAloud text="Hello, learner"/>);
  fireEvent.click(screen.getByRole('button',{name:'Read Aloud'}));expect(synth.speak.mock.calls[0][0].lang).toBe('en-US');
  fireEvent.click(screen.getByRole('button',{name:'Pause'}));expect(synth.pause).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button',{name:'Resume'}));expect(synth.resume).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button',{name:'Replay'}));expect(synth.speak).toHaveBeenCalledTimes(2);
  state.settings.language='fil';view.rerender(<ReadAloud text="Kumusta, mag-aaral"/>);
  fireEvent.click(screen.getByRole('button',{name:'Basahin'}));expect(synth.speak.mock.calls[2][0].lang).toBe('fil-PH');expect(synth.speak.mock.calls[2][0].voice.name).toBe('Tagalog');
  view.unmount();expect(synth.cancel).toHaveBeenCalled();
});
test('Read Aloud can be disabled',()=>{state.settings.readAloud=false;render(<ReadAloud text="Hello"/>);expect(screen.queryByRole('button')).toBeNull();});
