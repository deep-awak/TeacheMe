type Props = {
  desktopViewBox: string;
  desktopPath: string;
  mobileViewBox: string;
  mobilePath: string;
  exitPercentDesktop?: number;
  strokeColor?: string;
  strokeOpacity?: number;
};

export function SectionRoadPath({
  desktopViewBox,
  desktopPath,
  mobileViewBox,
  mobilePath,
  exitPercentDesktop,
  strokeColor = '#C43914',
  strokeOpacity = 0.38,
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
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray="1.5 10"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox={mobileViewBox}
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full lg:hidden"
      >
        <path
          d={mobilePath}
          fill="none"
          stroke={strokeColor}
          strokeOpacity={strokeOpacity * 0.85}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeDasharray="1.5 9"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {typeof exitPercentDesktop === 'number' && (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="pointer-events-none absolute bottom-1.5 hidden h-3.5 w-3.5 -translate-x-1/2 lg:block"
          style={{ left: `${exitPercentDesktop}%`, color: strokeColor, opacity: Math.min(1, strokeOpacity + 0.22) }}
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
