import { useId } from "react";

/** Eight-point stars after Cairo's tentmaker appliqué. Decoration only. */
export function Khayamiya({ className }: { className?: string }) {
  const id = useId();
  const star = (size: number) => (
    <>
      <rect x={-size} y={-size} width={size * 2} height={size * 2} />
      <rect
        x={-size}
        y={-size}
        width={size * 2}
        height={size * 2}
        transform="rotate(45)"
      />
    </>
  );

  return (
    <svg aria-hidden="true" className={className}>
      <defs>
        <pattern id={id} width="120" height="120" patternUnits="userSpaceOnUse">
          <g transform="translate(60 60)">
            <g fill="var(--color-hero-pattern)">{star(36)}</g>
            <g fill="var(--color-hero)">{star(25)}</g>
            <g fill="var(--color-hero-pattern)">{star(17)}</g>
            <circle r="8" fill="var(--color-expense)" />
          </g>
          {[
            [0, 0],
            [120, 0],
            [0, 120],
            [120, 120],
          ].map(([x, y]) => (
            <rect
              key={`${x}-${y}`}
              x={-13}
              y={-13}
              width={26}
              height={26}
              transform={`translate(${x} ${y}) rotate(45)`}
              fill="var(--color-hero-pattern)"
            />
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
