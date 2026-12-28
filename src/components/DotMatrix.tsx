import { useMemo } from 'react';

/** Crisp circular dot-matrix glyphs adapted directly from the design template. */
const GLYPHS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['010', '110', '010', '010', '010', '010', '111'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '.': ['0', '0', '0', '0', '0', '0', '1'],
  ',': ['0', '0', '0', '0', '0', '1', '1'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  I: ['111', '010', '010', '010', '010', '010', '111'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
  c: ['00000', '00000', '01110', '10001', '10000', '10001', '01110'],
  e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
  g: ['00000', '00000', '01111', '10001', '01111', '00001', '01110'],
  i: ['1', '0', '1', '1', '1', '1', '1'],
  l: ['10', '10', '10', '10', '10', '10', '01'],
  n: ['00000', '00000', '11110', '10001', '10001', '10001', '10001'],
  r: ['00000', '00000', '10110', '11001', '10000', '10000', '10000'],
  s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
  t: ['010', '010', '111', '010', '010', '010', '001'],
};

interface DotMatrixProps {
  text: string;
  pitchX?: number;
  pitchY?: number;
  radius?: number;
  className?: string;
  ariaLabel?: string;
}

/** Renders a short display word or live numeric readout as an SVG dot grid. */
export function DotMatrix({
  text,
  pitchX = 4.6,
  pitchY = 4,
  radius = 1.75,
  className,
  ariaLabel,
}: DotMatrixProps) {
  const { width, dots } = useMemo(() => {
    const gap = 1;
    let cursor = 0;
    const coords: [number, number][] = [];
    const chars = [...text];
    chars.forEach((char, idx) => {
      const rows = GLYPHS[char] ?? GLYPHS[char.toLowerCase()] ?? GLYPHS['0']!;
      const colCount = rows[0]?.length ?? 1;
      rows.forEach((row, y) => {
        [...row].forEach((on, col) => {
          if (on === '1') coords.push([cursor + col * pitchX + radius, y * pitchY + radius]);
        });
      });
      cursor += colCount * pitchX + (idx === chars.length - 1 ? 0 : gap * pitchX);
    });
    return {
      width: Math.max(1, cursor + radius * 0.4),
      dots: coords,
    };
  }, [text, pitchX, pitchY, radius]);

  const height = 6 * pitchY + radius * 2;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-label={ariaLabel ?? text}
      style={{ overflow: 'visible', display: 'block' }}
    >
      {dots.map(([cx, cy], idx) => (
        <circle key={idx} cx={cx} cy={cy} r={radius} fill="currentColor" />
      ))}
    </svg>
  );
}
