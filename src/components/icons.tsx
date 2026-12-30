import type { ReactNode } from 'react'
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa6'
import { iconProps } from '../lib/iconProps'
import { sketch, type Dot } from '../sections/story/pencil'
import { PencilIcon } from './PencilIcon'

export function WhatsappIcon() {
  return <FaWhatsapp {...iconProps} />
}

/** Logo da rede de um link de contato, pelo endereço. */
export function LinkIcon({ url }: { url: string }) {
  if (/linkedin\.com/i.test(url)) return <FaLinkedin {...iconProps} />
  if (/github\.com/i.test(url)) return <FaGithub {...iconProps} />
  if (/wa\.me|whatsapp\.com/i.test(url)) return <WhatsappIcon />
  return <PencilIcon name="link" />
}

/** Traços de um desenho pequeno numa cor só, prontos para um `<path>`. */
const drawn = (seed: number, width: number, ...lines: Dot[][]) =>
  sketch(seed, (pencil) => lines.forEach((line) => pencil.line(line, { loose: false })), width)
    .map(({ d }) => d)
    .join('')

/** Ícones que só a busca usa, no mesmo quadrado de 96 do PencilIcon. */
const PALETTE_SHAPES = {
  hash: drawn(
    120,
    9,
    [
      [38, 10],
      [27, 86],
    ],
    [
      [70, 11],
      [60, 87],
    ],
    [
      [13, 35],
      [87, 34],
    ],
    [
      [10, 63],
      [83, 62],
    ],
  ),
  folder: drawn(
    121,
    8.5,
    [
      [9, 80],
      [10, 18],
      [38, 17],
      [48, 30],
      [87, 31],
      [86, 80],
      [8, 79],
    ],
    [
      [11, 45],
      [86, 44],
    ],
  ),
  globe: drawn(
    122,
    8,
    [
      [48, 9],
      [76, 19],
      [88, 47],
      [77, 76],
      [49, 88],
      [20, 77],
      [8, 49],
      [19, 20],
      [49, 9],
    ],
    [
      [48, 10],
      [32, 30],
      [31, 65],
      [48, 87],
      [65, 65],
      [64, 30],
      [48, 10],
    ],
    [
      [10, 49],
      [87, 48],
    ],
  ),
  pointer: drawn(123, 8.5, [
    [22, 9],
    [23, 76],
    [39, 61],
    [53, 88],
    [65, 82],
    [52, 56],
    [75, 53],
    [21, 9],
  ]),
  /** Três riscos de garra */
  claw: drawn(
    125,
    9,
    [
      [30, 12],
      [24, 46],
      [12, 78],
    ],
    [
      [56, 10],
      [52, 48],
      [38, 86],
    ],
    [
      [82, 14],
      [80, 48],
      [66, 80],
    ],
  ),
  enter: drawn(
    124,
    9,
    [
      [84, 17],
      [85, 58],
      [14, 59],
    ],
    [
      [36, 36],
      [13, 59],
      [37, 82],
    ],
  ),
}

interface PaletteIconProps {
  name: keyof typeof PALETTE_SHAPES
  className?: string
}

export function PaletteIcon({ name, className = '' }: PaletteIconProps) {
  return (
    <Square size={96} className={`icon ${className}`.trimEnd()}>
      <path d={PALETTE_SHAPES[name]} />
    </Square>
  )
}

const MENU_LINES = [
  drawn(130, 4, [
    [6, 13],
    [25, 12],
    [42, 13],
  ]),
  drawn(131, 4, [
    [7, 24],
    [22, 25],
    [41, 24],
  ]),
  drawn(132, 4, [
    [6, 35],
    [24, 34],
    [42, 36],
  ]),
]

/** Três traços que viram um X quando o menu abre; o movimento fica em Header.css. */
export function MenuIcon({ className }: { className: string }) {
  return (
    <Square size={48} className={className}>
      {MENU_LINES.map((d, index) => (
        <path key={index} d={d} />
      ))}
    </Square>
  )
}

function Square(props: { size: number; className: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${props.size} ${props.size}`}
      width="1.25rem"
      height="1.25rem"
      className={props.className}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {props.children}
    </svg>
  )
}
