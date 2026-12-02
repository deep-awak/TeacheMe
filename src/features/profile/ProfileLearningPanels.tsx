import { BookOpenCheck } from 'lucide-react';
import type { ProfileBadge, ProfileBadgeCategory, ProfileLearningData } from '../../../../api_teachme/packages/shared/src';

const badgeLabels: Record<ProfileBadgeCategory, string> = {
  QUIZ: 'Quiz',
  CONCOURS: 'Concours',
  EVENEMENT: 'Événement',
  ELECTION: 'Vie de classe',
};
const badgeMedals: Record<ProfileBadgeCategory, { x: number; y: number }> = {
  QUIZ: { x: 22, y: 177 },
  CONCOURS: { x: 22, y: 23 },
  EVENEMENT: { x: 346, y: 177 },
  ELECTION: { x: 454, y: 177 },
};

export function GradeTrendChart({ bulletins }: { bulletins: ProfileLearningData['bulletins'] }) {
  if (bulletins.length === 0) {
    return (
      <div className="flex min-h-56 flex-col items-center justify-center rounded-xl bg-[#FAF9F7] px-5 text-center">
        <BookOpenCheck className="h-8 w-8 text-[#C43914]" />
        <p className="mt-3 text-sm font-semibold text-[#1E2430]">Aucune note à afficher pour le moment</p>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-[#788296]">La progression apparaîtra ici après le dépôt d’un bulletin et votre accord pour afficher son résumé dans le profil.</p>
      </div>
    );
  }
  const width = 720;
  const height = 270;
  const left = 44;
  const right = 18;
  const top = 18;
  const bottom = 48;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const points = bulletins.map((bulletin, index) => ({
    x: bulletins.length === 1 ? left + plotWidth / 2 : left + (index / (bulletins.length - 1)) * plotWidth,
    y: top + ((20 - bulletin.average) / 20) * plotHeight,
    bulletin,
  }));
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const firstPoint = points[0];
  const lastPoint = points[points.length - 1];
  const area = firstPoint && lastPoint ? `${line} L ${lastPoint.x} ${top + plotHeight} L ${firstPoint.x} ${top + plotHeight} Z` : '';
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Évolution des moyennes générales des bulletins, sur 20" className="min-w-[520px] w-full">
        <defs><linearGradient id="grade-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#C43914" stopOpacity="0.22" /><stop offset="100%" stopColor="#C43914" stopOpacity="0.01" /></linearGradient></defs>
        {[0, 5, 10, 15, 20].map((score) => {
          const y = top + ((20 - score) / 20) * plotHeight;
          return <g key={score}><line x1={left} x2={width - right} y1={y} y2={y} stroke="#E7E3DD" strokeDasharray={score === 0 ? undefined : '4 5'} /><text x={left - 10} y={y + 4} textAnchor="end" fill="#788296" fontSize="11">{score}</text></g>;
        })}
        <path d={area} fill="url(#grade-area)" />
        <path d={line} fill="none" stroke="#C43914" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" />
        {points.map(({ x, y, bulletin }) => (
          <g key={bulletin.id}>
            <circle cx={x} cy={y} r="5" fill="white" stroke="#C43914" strokeWidth="3"><title>{`${bulletin.period} : ${bulletin.average.toFixed(1)} / 20`}</title></circle>
            <text x={x} y={height - 16} textAnchor="middle" fill="#525C6E" fontSize="10">{bulletin.period.length > 16 ? `${bulletin.period.slice(0, 14)}…` : bulletin.period}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function BadgeCard({ badge }: { badge: ProfileBadge }) {
  const medal = badgeMedals[badge.category];
  return (
    <li className="flex items-start gap-3 rounded-xl border border-[#E7E3DD] bg-white p-3.5">
      <span aria-hidden="true" className="h-[74px] w-[54px] shrink-0 rounded-lg bg-[#10062B]" style={{ backgroundImage: 'url(/assets/images/achievement-medals.png)', backgroundPosition: `${-medal.x / 2}px ${-medal.y / 2}px`, backgroundRepeat: 'no-repeat', backgroundSize: '285px 175px' }} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#1E2430]">{badge.title}</span>
        <span className="mt-0.5 block text-xs leading-relaxed text-[#788296]">{badge.description}</span>
        <span className="mt-2 block text-[10px] font-semibold uppercase tracking-wide text-accent-foreground">
          {badgeLabels[badge.category]}
        </span>
      </span>
      <time className="shrink-0 text-[10px] text-muted-foreground" dateTime={badge.earnedAt}>{new Date(badge.earnedAt).toLocaleDateString('fr-FR')}</time>
    </li>
  );
}
