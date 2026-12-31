interface DieFaceProps {
  value: number;
  size?: number;
  className?: string;
}

const PIPS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

export function DieFace({ value, size = 24, className = '' }: DieFaceProps) {
  const pips = PIPS[value] ?? [];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect
        x="4"
        y="4"
        width="92"
        height="92"
        rx="18"
        fill="#faf5e8"
        stroke="#c9b78f"
        strokeWidth="5"
      />
      {pips.map(([cx, cy], idx) => (
        <circle
          key={idx}
          cx={cx}
          cy={cy}
          r={value === 1 ? 13 : 9.5}
          fill={value === 1 ? '#b33a2b' : '#18261e'}
        />
      ))}
    </svg>
  );
}
