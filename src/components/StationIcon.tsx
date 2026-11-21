import { ChurchIcon, HouseIcon, LandmarkIcon, SchoolIcon, TreesIcon } from 'lucide-react';
import type { Station } from '../types/game';

const ICONS = {
  home: HouseIcon,
  school: SchoolIcon,
  hall: LandmarkIcon,
  church: ChurchIcon,
  trees: TreesIcon
} as const;

export function StationIcon({ icon, className }: {icon: Station['icon'];className?: string;}) {
  const Icon = ICONS[icon];
  return <Icon className={className} strokeWidth={2.5} />;
}