import type { Station } from '../types/game';

const portraits = import.meta.glob('../../assets/graphics/npc_*.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function npcPortrait(stationId: Station['id']) {
  return portraits[`../../assets/graphics/npc_${stationId}.png`];
}

/** Shared full-body artwork for map hosts, dialogue, and station scenes. */
export function NpcCharacter({ station, size = 6 }: { station: Station; size?: number }) {
  return <img
    src={npcPortrait(station.id)}
    alt={station.host}
    draggable={false}
    className="shrink-0 object-contain"
    style={{ width: 8 * size, height: 12 * size }}
  />;
}
