import { sketch, type Dot } from '../sections/story/pencil'

/** Volta em facetas, para a lupa e os elos. */
const loop = (x: number, y: number, radius: number, sides = 10): Dot[] =>
  Array.from({ length: sides + 1 }, (_, index) => {
    const angle = 0.6 + (index / sides) * Math.PI * 2
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]
  })

/** Traços de cada ícone, num quadrado de 96. */
const SHAPES = {
  'arrow-right': [
    [
      [9, 50],
      [46, 47],
      [86, 48],
    ],
    [
      [56, 20],
      [87, 48],
      [58, 78],
    ],
  ],
  'arrow-left': [
    [
      [87, 47],
      [50, 49],
      [10, 48],
    ],
    [
      [40, 19],
      [9, 48],
      [38, 77],
    ],
  ],
  'arrow-up': [
    [
      [49, 88],
      [47, 48],
      [48, 10],
    ],
    [
      [19, 40],
      [48, 9],
      [77, 38],
    ],
  ],
  'chevron-down': [
    [
      [17, 34],
      [48, 66],
      [80, 32],
    ],
  ],
  search: [
    loop(40, 40, 27),
    [
      [60, 61],
      [86, 87],
    ],
  ],
  close: [
    [
      [20, 21],
      [77, 76],
    ],
    [
      [78, 19],
      [19, 78],
    ],
  ],
  download: [
    [
      [49, 9],
      [47, 62],
    ],
    [
      [25, 41],
      [48, 64],
      [72, 40],
    ],
    [
      [12, 62],
      [13, 86],
      [84, 85],
      [85, 61],
    ],
  ],
  mail: [
    [
      [9, 22],
      [87, 21],
      [86, 76],
      [10, 77],
      [9, 20],
    ],
    [
      [10, 24],
      [48, 53],
      [86, 23],
    ],
  ],
  link: [
    loop(32, 62, 20, 8),
    loop(64, 34, 20, 8),
    [
      [36, 60],
      [61, 37],
    ],
  ],
  sound: [
    [
      [10, 36],
      [27, 35],
      [50, 16],
      [51, 81],
      [27, 61],
      [11, 62],
      [10, 34],
    ],
    [
      [64, 35],
      [71, 48],
      [64, 62],
    ],
    [
      [77, 22],
      [88, 47],
      [78, 75],
    ],
  ],
  mute: [
    [
      [10, 36],
      [27, 35],
      [50, 16],
      [51, 81],
      [27, 61],
      [11, 62],
      [10, 34],
    ],
    [
      [64, 37],
      [88, 61],
    ],
    [
      [89, 36],
      [63, 62],
    ],
  ],
} satisfies Record<string, Dot[][]>

export type PencilIconName = keyof typeof SHAPES

const DRAWN = Object.fromEntries(
  Object.entries(SHAPES).map(([name, lines], index) => {
    const marks = sketch(
      90 + index,
      (pencil) => (lines as Dot[][]).forEach((line) => pencil.line(line, { loose: false })),
      8.5,
    )
    return [name, marks.map(({ d }) => d).join('')]
  }),
) as Record<PencilIconName, string>

interface PencilIconProps {
  name: PencilIconName
  className?: string
}

/** Ícone de interface desenhado a lápis, na cor do texto. Decorativo: o rótulo fica ao lado. */
export function PencilIcon({ name, className = '' }: PencilIconProps) {
  return (
    <svg
      viewBox="0 0 96 96"
      width="1.25rem"
      height="1.25rem"
      className={`icon ${className}`.trimEnd()}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d={DRAWN[name]} />
    </svg>
  )
}
