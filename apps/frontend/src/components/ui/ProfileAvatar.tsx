const AVATAR_COUNT = 24;
const backgrounds = ['#FCE8DF', '#E3F1EC', '#E6ECFA', '#F6EBCF', '#F1E5F4', '#DFF0F3'];
const skinTones = ['#F2C9A5', '#DDA77D', '#C9875D', '#A96845', '#8B553D', '#F4D6BD'];
const hairColors = ['#292522', '#51372C', '#272D3A', '#70482F', '#342A43', '#493C35'];
const shirtColors = ['#C43914', '#26705C', '#365B9A', '#A46A16', '#76518A', '#327888'];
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
  const background = backgrounds[index % backgrounds.length] ?? backgrounds[0];
  const skin = skinTones[(index * 5 + 1) % skinTones.length] ?? skinTones[0];
  const hair = hairColors[(index * 7 + 2) % hairColors.length] ?? hairColors[0];
  const shirt = shirtColors[(index * 3 + 4) % shirtColors.length] ?? shirtColors[0];
  const curlyHair = index % 3 === 0;
  const glasses = index % 5 === 0;

  return (
    <svg
      viewBox="0 0 128 128"
      role="img"
      aria-label={`Portrait illustré de ${name}`}
      className={`${sizeClasses[size]} shrink-0 rounded-full ${className}`}
    >
      <circle cx="64" cy="64" r="64" fill={background} />
      <path d="M17 128c4-26 20-40 47-40s43 14 47 40" fill={shirt} />
      <path d="M36 58c-9-24 2-43 28-43s37 19 28 43v18H36z" fill={hair} />
      <circle cx="35" cy="64" r="7" fill={skin} />
      <circle cx="93" cy="64" r="7" fill={skin} />
      <ellipse cx="64" cy="61" rx="29" ry="35" fill={skin} />
      {curlyHair ? (
        <path d="M35 48c-3-18 10-34 29-34s32 16 29 34c-6-5-10-12-11-18-8 9-22 14-47 15z" fill={hair} />
      ) : (
        <path d="M36 49c2-20 12-29 28-29s26 9 28 29c-8-2-15-9-19-17-10 10-22 15-37 17z" fill={hair} />
      )}
      <path d="M50 61h5m18 0h5" stroke="#382C27" strokeLinecap="round" strokeWidth="3" />
      <path d="M61 70c2 2 4 2 6 0" fill="none" stroke="#A96845" strokeLinecap="round" strokeWidth="2" />
      <path d="M56 80c5 4 11 4 16 0" fill="none" stroke="#854C43" strokeLinecap="round" strokeWidth="2.5" />
      {glasses && (
        <g fill="none" stroke="#344054" strokeWidth="2">
          <circle cx="52" cy="62" r="8" />
          <circle cx="76" cy="62" r="8" />
          <path d="M60 62h8" />
        </g>
      )}
      <path d="M52 96c4 5 8 7 12 7s8-2 12-7" fill="none" stroke="#F2C9A5" strokeLinecap="round" strokeWidth="3" />
    </svg>
  );
}
