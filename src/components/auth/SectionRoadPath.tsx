type Props = {
  desktopViewBox: string;
  desktopPath: string;
  mobileViewBox?: string;
  mobilePath?: string;
  exitPercentDesktop?: number;
  strokeColor?: string;
  strokeOpacity?: number;
};

export function SectionRoadPath({
  desktopViewBox,
  desktopPath,
  exitPercentDesktop,
  strokeColor = '#0EA5E9',
  strokeOpacity = 0.26,
}: Props) {
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox={desktopViewBox}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 hidden h-full w-full lg:block"
      >
        <path
          d={desktopPath}
          fill="none"
          stroke={strokeColor}
          strokeOpacity={strokeOpacity}
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeDasharray="2 10"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {typeof exitPercentDesktop === 'number' && (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="pointer-events-none absolute bottom-1.5 hidden h-3.5 w-3.5 -translate-x-1/2 lg:block"
          style={{ left: `${exitPercentDesktop}%`, color: strokeColor, opacity: Math.min(1, strokeOpacity + 0.25) }}
        >
          <path
            d="M3.5 5.5 8 10.5l4.5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </>
  );
}
