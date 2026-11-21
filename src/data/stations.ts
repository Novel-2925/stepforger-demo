import tutorials from '../../assets/tutorials.json';
import type { Station, StationId } from '../types/game';
import { SKIN } from './shop';

export const stations: Station[] = [
{
  id: 'home',
  name: 'Home',
  nameFil: 'Bahay',
  host: 'Nanay Rosa',
  role: 'Mother',
  roleFil: 'Nanay',
  greeting: tutorials.home.opening,
  greetingFil: tutorials.home.opening,
  color: '#ff8a5b',
  icon: 'home',
  mapX: 12,
  mapY: 70,
  look: { skin: SKIN, shirt: '#ff7aa8', pants: '#7c4a2d', hat: 'bun', hatColor: '#4a2c1a', face: 'smile' }
},
{
  id: 'school',
  name: 'School',
  nameFil: 'Paaralan',
  host: "Ma'am Santos",
  role: 'Teacher',
  roleFil: 'Guro',
  greeting: tutorials.school.opening,
  greetingFil: tutorials.school.opening,
  color: '#335fff',
  icon: 'school',
  mapX: 31,
  mapY: 30,
  look: { skin: SKIN, shirt: '#f4f4f0', pants: '#1e3a8a', hat: 'hair', hatColor: '#2b1a10', face: 'glasses' }
},
{
  id: 'barangay',
  name: 'Barangay Hall',
  nameFil: 'Bulwagan ng Barangay',
  host: 'Kapitan Ramon',
  role: 'Captain',
  roleFil: 'Kapitan',
  greeting: tutorials.barangay.opening,
  greetingFil: tutorials.barangay.opening,
  color: '#02a35f',
  icon: 'hall',
  mapX: 51,
  mapY: 66,
  look: { skin: SKIN, shirt: '#efe6cc', pants: '#1b1d1f', hat: 'cap', hatColor: '#1e3a8a', face: 'grin' }
},
{
  id: 'church',
  name: 'Church',
  nameFil: 'Simbahan',
  host: 'Father Miguel',
  role: 'Priest',
  roleFil: 'Pari',
  greeting: tutorials.church.opening,
  greetingFil: tutorials.church.opening,
  color: '#8b5cf6',
  icon: 'church',
  mapX: 70,
  mapY: 28,
  look: { skin: SKIN, shirt: '#22252a', pants: '#22252a', hat: 'hair', hatColor: '#9aa1a8', face: 'smile' }
},
{
  id: 'libuacan',
  name: 'Libuacan',
  nameFil: 'Libuacan',
  host: 'Mang Isko',
  role: 'Caretaker',
  roleFil: 'Tagapangalaga',
  greeting: tutorials.libuacan.opening,
  greetingFil: tutorials.libuacan.opening,
  color: '#c8963e',
  icon: 'trees',
  mapX: 88,
  mapY: 66,
  look: { skin: SKIN, shirt: '#4a7c3a', pants: '#6b4423', hat: 'salakot', hatColor: '#c8963e', face: 'wink' }
}];


export function getStation(id: StationId): Station {
  return stations.find((s) => s.id === id) ?? stations[0];
}
