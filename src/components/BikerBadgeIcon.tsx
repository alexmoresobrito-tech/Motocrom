import {
  Compass,
  Crown,
  Flame,
  Gauge,
  HardHat,
  Shield,
  Trophy,
  Zap,
} from 'lucide-react';
import { BIKER_BADGES, type BikerBadgeId } from '../utils/preferences';

export function BikerBadgeIcon({
  badgeId,
  className = 'w-4 h-4',
}: {
  badgeId: BikerBadgeId;
  className?: string;
}) {
  switch (badgeId) {
    case 'flame':
      return <Flame className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'gauge':
      return <Gauge className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'helmet':
    default:
      return <HardHat className={className} />;
  }
}

export function getBadgeMeta(badgeId: BikerBadgeId) {
  return BIKER_BADGES.find((b) => b.id === badgeId) ?? BIKER_BADGES[0];
}
