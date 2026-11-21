import type { CharacterSet, Consumable, Equipped, ShopItem } from '../types/game';
import wardrobe from '../../assets/wardrobe.json';

export const SKIN = '#f8cda6';

export const shopItems: ShopItem[] = [
// Starter (free) items
{ id: 'hat-none', name: 'No Hat', slot: 'hat', price: 0, hat: 'none' },
{ id: 'face-smile', name: 'Classic Smile', slot: 'face', price: 0, face: 'smile' },
{ id: 'shirt-noob', name: 'Classic Blue Tee', slot: 'shirt', price: 0, color: '#0d69ac' },
{ id: 'pants-noob', name: 'Classic Green Pants', slot: 'pants', price: 0, color: '#a4bd47' },

// Costumes (single pieces)
{ id: 'face-grin', name: 'Big Grin', slot: 'face', price: 50, face: 'grin' },
{ id: 'hat-cap-red', name: 'Red Cap', slot: 'hat', price: 120, hat: 'cap', color: '#e5373a' },
{ id: 'face-wink', name: 'Wink', slot: 'face', price: 150, face: 'wink' },
{ id: 'shirt-barong', name: 'Barong Tagalog', slot: 'shirt', price: 250, color: '#efe6cc' },
{ id: 'hat-salakot', name: 'Salakot', slot: 'hat', price: 350, hat: 'salakot', color: '#c8963e' },
{ id: 'pants-denim', name: 'Denim Jeans', slot: 'pants', price: 400, color: '#3b5b8c' },
{ id: 'face-cool', name: 'Cool Shades', slot: 'face', price: 600, face: 'cool' },
{ id: 'shirt-mango', name: 'Mango Hoodie', slot: 'shirt', price: 900, color: '#ffb800' },
{ id: 'hat-tophat', name: 'Classy Top Hat', slot: 'hat', price: 1500, hat: 'tophat', color: '#1b1d1f' },
{ id: 'shirt-galaxy', name: 'Galaxy Tee', slot: 'shirt', price: 2500, color: '#3a2a7a' },
{ id: 'pants-gold', name: 'Gilded Trousers', slot: 'pants', price: 5000, color: '#d4a017' },
{ id: 'hat-crown-legend', name: 'Crown of Legends', slot: 'hat', price: 10000, hat: 'crown', color: '#ffd23f' },

// Character set parts
{ id: 'jeep-hat', name: 'Racer Cap', slot: 'hat', price: 150, setId: 'set-jeepney', hat: 'cap', color: '#ffb800' },
{ id: 'jeep-shirt', name: 'Racer Jacket', slot: 'shirt', price: 200, setId: 'set-jeepney', color: '#e5373a' },
{ id: 'jeep-pants', name: 'Racer Pants', slot: 'pants', price: 150, setId: 'set-jeepney', color: '#2b2f33' },

{ id: 'knight-hat', name: 'Bayani Helmet', slot: 'hat', price: 300, setId: 'set-bayani', hat: 'helmet', color: '#b8c2cc' },
{ id: 'knight-shirt', name: 'Bayani Tunic', slot: 'shirt', price: 400, setId: 'set-bayani', color: '#335fff' },
{ id: 'knight-pants', name: 'Bayani Greaves', slot: 'pants', price: 300, setId: 'set-bayani', color: '#6b7280' },

{ id: 'ninja-hat', name: 'Cyber Hood', slot: 'hat', price: 1200, setId: 'set-ninja', hat: 'hood', color: '#1f2933' },
{ id: 'ninja-shirt', name: 'Neon Gi', slot: 'shirt', price: 1500, setId: 'set-ninja', color: '#0fb5a2' },
{ id: 'ninja-pants', name: 'Shadow Pants', slot: 'pants', price: 1300, setId: 'set-ninja', color: '#1f2933' },

{ id: 'datu-hat', name: 'Datu Crown', slot: 'hat', price: 3000, setId: 'set-datu', hat: 'crown', color: '#ffb800' },
{ id: 'datu-shirt', name: 'Royal Vest', slot: 'shirt', price: 4000, setId: 'set-datu', color: '#a3241f' },
{ id: 'datu-pants', name: 'Royal Trousers', slot: 'pants', price: 3500, setId: 'set-datu', color: '#5a2a12' },
...(wardrobe as ShopItem[]).map(i => ({ ...i, ...(i.slot === 'hat' ? { hat: i.design as ShopItem['hat'] } : {}), ...(i.slot === 'face' ? { face: i.design as ShopItem['face'] } : {}) }))];


export const characterSets: CharacterSet[] = [
{
  id: 'set-jeepney',
  name: 'Jeepney Racer',
  tagline: 'Fast feet, faster routes.',
  setPrice: 400,
  partIds: ['jeep-hat', 'jeep-shirt', 'jeep-pants'],
  stage: '#ffe1a3'
},
{
  id: 'set-bayani',
  name: 'Bayani Knight',
  tagline: 'Armor for brave little heroes.',
  setPrice: 800,
  partIds: ['knight-hat', 'knight-shirt', 'knight-pants'],
  stage: '#cdd9ff'
},
{
  id: 'set-ninja',
  name: 'Cyber Ninja',
  tagline: 'Silent steps, glowing style.',
  setPrice: 3500,
  partIds: ['ninja-hat', 'ninja-shirt', 'ninja-pants'],
  stage: '#bff0e8'
},
{
  id: 'set-datu',
  name: 'Golden Datu',
  tagline: 'Rule every station in gold.',
  setPrice: 9000,
  partIds: ['datu-hat', 'datu-shirt', 'datu-pants'],
  stage: '#ffe08a'
}];


export const consumables: Consumable[] = [
{
  kind: 'hint',
  name: 'Hint',
  description: 'Lights up the next correct tile while you play.',
  price: 50,
  amount: 1
},
{
  kind: 'energy',
  name: 'Energy Pack',
  description: 'Adds 50 energy instantly — no waiting.',
  price: 100,
  amount: 50
},
{
  kind: 'boost',
  name: 'Heart Boost',
  description: 'Start one level with 6 hearts instead of 3.',
  price: 500,
  amount: 1
}];


export const DEFAULT_OWNED = ['hat-none', 'face-smile', 'shirt-noob', 'pants-noob', 'hair-auto', 'shoes-white'];

export const DEFAULT_EQUIPPED: Equipped = {
  hat: 'hat-none',
  face: 'face-smile',
  shirt: 'shirt-noob',
  pants: 'pants-noob'
  ,hair: 'hair-auto', shoes: 'shoes-white'
};

export function getItem(id: string): ShopItem | undefined {
  return shopItems.find((item) => item.id === id);
}
