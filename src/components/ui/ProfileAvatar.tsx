import { publicAsset } from '@/lib/publicAsset';

const AVATAR_COUNT = 24;
const GRID_COLS = 6;
const GRID_ROWS = 4;

const sizeClasses = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-16 w-16',
  xl: 'h-24 w-24',
} as const;

export function ProfileAvatar({
  avatarId,
  name,
  size = 'md',
  className = '',
}: {
  avatarId: number;
  name: string;
  size?: keyof typeof sizeClasses;
  className?: string;
}) {
  const index = ((Math.trunc(avatarId) % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT;
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  const posX = (col / (GRID_COLS - 1)) * 100;
  const posY = (row / (GRID_ROWS - 1)) * 100;

  return (
    <span
      role="img"
      aria-label={`Avatar 3D de ${name}`}
      className={`${sizeClasses[size]} inline-block shrink-0 overflow-hidden rounded-full bg-[#2E3136] bg-no-repeat ring-1 ring-black/10 ${className}`}
      style={{
        backgroundImage: `url(${publicAsset('assets/images/avatars/avatars-sheet.webp')})`,
        backgroundSize: `${GRID_COLS * 100}% ${GRID_ROWS * 100}%`,
        backgroundPosition: `${posX}% ${posY}%`,
      }}
    />
  );
}
