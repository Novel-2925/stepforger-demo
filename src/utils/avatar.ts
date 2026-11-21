import type { AvatarId, AvatarLook, CharacterSet, Equipped, Gender, ShopItem } from '../types/game';
import { DEFAULT_EQUIPPED, SKIN, getItem } from '../data/shop';

export const AVATAR_COLORS: Record<AvatarId, {shirt: string; pants: string;}> = {
  blue: { shirt: '#335fff', pants: '#244b91' },
  red: { shirt: '#e5373a', pants: '#8b2c45' },
  green: { shirt: '#02a35f', pants: '#315f44' },
  purple: { shirt: '#8b5cf6', pants: '#563c99' }
};

export function lookForGender(eq: Equipped, gender: Gender | null, avatarId: AvatarId = 'blue'): AvatarLook {
  const base = lookFromEquipped(eq);
  const colors = AVATAR_COLORS[avatarId];
  const shirt = eq.shirt === DEFAULT_EQUIPPED.shirt ? colors.shirt : base.shirt;
  const pants = eq.pants === DEFAULT_EQUIPPED.pants ? colors.pants : base.pants;
  if (!gender) return { ...base, shirt, pants };
  if (gender === 'male') return { ...base, shirt, pants, hair: base.hair ?? 'short', feminine: false };
  return {
    ...base,
    hair: base.hair ?? 'long',
    feminine: true,
    shirt,
    pants
  };
}

export function lookFromEquipped(eq: Equipped): AvatarLook {
  const hat = getItem(eq.hat);
  const face = getItem(eq.face);
  const shirt = getItem(eq.shirt);
  const pants = getItem(eq.pants);
  const hair = getItem(eq.hair);
  const shoes = getItem(eq.shoes);
  return {
    skin: SKIN,
    hat: hat?.hat ?? 'none',
    hatColor: hat?.color ?? '#1b1d1f',
    face: face?.face ?? 'smile',
    shirt: shirt?.color ?? '#0d69ac',
    pants: pants?.color ?? '#a4bd47'
    ,hair: hair?.design === 'auto' ? undefined : hair?.design as AvatarLook['hair'],
    hairColor: hair?.color ?? '#432b26', shoes: shoes?.color ?? '#f8fafc', shoeStyle: shoes?.design,
    shirtStyle: shirt?.design, pantsStyle: pants?.design
  };
}

export function lookWithItem(eq: Equipped, item: ShopItem, gender: Gender | null = null): AvatarLook {
  return lookForGender({ ...eq, [item.slot]: item.id }, gender);
}

export function lookForSet(set: CharacterSet): AvatarLook {
  const eq: Equipped = { ...DEFAULT_EQUIPPED };
  set.partIds.forEach((id) => {
    const item = getItem(id);
    if (item) eq[item.slot] = item.id;
  });
  return lookFromEquipped(eq);
}

export function getSetCost(set: CharacterSet, owned: string[]): number {
  const remaining = set.partIds.
  filter((id) => !owned.includes(id)).
  reduce((sum, id) => sum + (getItem(id)?.price ?? 0), 0);
  const noneOwned = set.partIds.every((id) => !owned.includes(id));
  return noneOwned ? Math.min(set.setPrice, remaining) : remaining;
}
