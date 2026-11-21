export type StationId = 'home' | 'school' | 'barangay' | 'church' | 'libuacan';
export type Mode = 'easy' | 'normal' | 'hard';
export type Slot = 'hat' | 'face' | 'shirt' | 'pants' | 'hair' | 'shoes';
export type Language = 'en' | 'fil';
export type Quality = 'low' | 'medium' | 'high';
export type HatShape =
'none' |
'cap' |
'salakot' |
'crown' |
'helmet' |
'hood' |
'tophat' |
'hair' |
'bun';
export type FaceStyle = 'smile' | 'grin' | 'wink' | 'cool' | 'glasses';
export type Gender = 'male' | 'female';
export type AvatarId = 'blue' | 'red' | 'green' | 'purple';
export type ShopTab = 'characters' | 'costumes' | 'boosts';
export type ConsumableKind = 'hint' | 'energy' | 'boost';

export interface AvatarLook {
  skin: string;
  shirt: string;
  pants: string;
  hat: HatShape;
  hatColor: string;
  face: FaceStyle;
  hair?: 'short' | 'long' | 'buns';
  hairColor?: string;
  shoes?: string;
  shoeStyle?: string;
  shirtStyle?: string;
  pantsStyle?: string;
  feminine?: boolean;
}

export type Equipped = Record<Slot, string>;

export interface ShopItem {
  id: string;
  name: string;
  slot: Slot;
  price: number;
  setId?: string;
  color?: string;
  hat?: HatShape;
  face?: FaceStyle;
  nameFil?: string;
  design?: string;
}

export interface CharacterSet {
  id: string;
  name: string;
  tagline: string;
  setPrice: number;
  partIds: string[];
  stage: string;
}

export interface Consumable {
  kind: ConsumableKind;
  name: string;
  description: string;
  price: number;
  amount: number;
}

export interface Station {
  id: StationId;
  name: string;
  nameFil: string;
  host: string;
  role: string;
  roleFil: string;
  greeting: string;
  greetingFil: string;
  color: string;
  icon: 'home' | 'school' | 'hall' | 'church' | 'trees';
  mapX: number;
  mapY: number;
  look: AvatarLook;
}

export type Progress = Record<string, number>;
export type LevelScores = Record<string, number>;

export interface Settings {
  language: Language;
  sound: boolean;
  soundVolume: number;
  music: boolean;
  musicVolume: number;
  quality: Quality;
  readAloud?: boolean;
}

export type Screen =
{name: 'welcome';} |
{name: 'studentSetup';} |
{name: 'teacherAuth';} |
{name: 'teacherDashboard';} |
{name: 'home';} |
{name: 'map';} |
{name: 'station';stationId: StationId;} |
{
  name: 'level';
  stationId: StationId;
  mode: Mode;
  index: number;
  boost: boolean;
  runId: number;
} |
{name: 'shop';tab?: ShopTab;} |
{name: 'locker';};
