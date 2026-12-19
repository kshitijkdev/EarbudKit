import { identify, difference } from '../../features/budLevels';
if (
  identify('Left earbud') !== 'Left' ||
  identify('Charging case') !== 'Case' ||
  identify('Left/Right') ||
  identify('1')
)
  throw Error('component detection');
if (difference(0, 21) !== 21 || difference(80) != null) throw Error('comparison');
