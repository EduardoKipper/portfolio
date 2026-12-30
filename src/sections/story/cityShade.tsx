import { UNIT, isoPoints, type Point3 } from '../isometric'
import { randomFrom, screen, toPath, type Face, type Place } from './cityGeometry'
import { houseHeight, pieces, type Footprint, type Piece } from './cityPlan'

/*
 * Sombras e textura da cidade, sem filtros: a borda macia é o mesmo contorno em traços cada vez mais
 * largos. A luz vem da direita da tela, a mesma que clareia as faces direitas dos blocos.
 */

/** Quanto a sombra anda no chão a cada unidade de altura. */
const CAST = { x: -0.42, y: 0.2 } as const

const dropped = ([x, y, z]: Point3): Point3 => [x + CAST.x * z, y + CAST.y * z, 0]

/** Contorno convexo de pontos no chão, sempre no mesmo sentido: sombras que se cruzam não somam. */
function hull(points: Point3[]): Face {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: Point3[]) => {
    const chain: Point3[] = []
    for (const point of list) {
      while (chain.length > 1) {
        const [a, b] = chain.slice(-2)
        const turn = (b[0] - a[0]) * (point[1] - a[1]) - (b[1] - a[1]) * (point[0] - a[0])
        if (turn > 0) break
        chain.pop()
      }
      chain.push(point)
    }
    return chain.slice(0, -1)
  }
  return [...half(sorted), ...half(sorted.toReversed())]
}

const corners = ({ x0, x1, y0, y1 }: Footprint, z: number): Point3[] => [
  [x0, y0, z],
  [x1, y0, z],
  [x1, y1, z],
  [x0, y1, z],
]

const blockShadow = (on: Footprint, height: number) =>
  hull([...corners(on, 0), ...corners(on, height).map(dropped)])

function shadowsOf(piece: Piece): Face[] {
  switch (piece.kind) {
    case 'tower': {
      const { x0, x1, y0, y1, h, roof, round } = piece
      if (round) {
        const [cx, cy, radius] = [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2]
        const base = Array.from({ length: 24 }, (_, index): Point3 => {
          const angle = (index * Math.PI) / 12
          return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), 0]
        })
        return [hull([...base, ...base.map(([x, y]) => dropped([x, y, h]))])]
      }
      const shadow = blockShadow(piece, h)
      if (roof !== 'mast') return [shadow]
      const crown = { x0: x0 + 0.3, x1: x0 + 1.2, y0: y0 + 0.3, y1: y0 + 1.2 }
      return [shadow, blockShadow(crown, h + 0.42)]
    }
    case 'house': {
      const { x0, x1, y0, y1, ridge } = piece
      const top = houseHeight(piece)
      const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2]
      const roof: Point3[] =
        ridge === 'x'
          ? [
              [x0, cy, top],
              [x1, cy, top],
            ]
          : [
              [cx, y0, top],
              [cx, y1, top],
            ]
      return [
        hull([...corners(piece, 0), ...corners(piece, 0.55).map(dropped), ...roof.map(dropped)]),
      ]
    }
    case 'tree': {
      const { x, y, size } = piece
      const crown = Array.from({ length: 12 }, (_, index): Point3 => {
        const angle = (index * Math.PI) / 6
        const reach = 0.28 * size
        return dropped([x + reach * Math.cos(angle), y + reach * Math.sin(angle), 0.62 * size])
      })
      return [hull([[x, y, 0], ...crown])]
    }
    default:
      return []
  }
}

const cityShadow = toPath(pieces.flatMap(shadowsOf))

/** Sombra de tudo o que não anda, num traçado só. */
export function GroundShadows() {
  return (
    <g className="city__shadows">
      {[14, 11, 8, 5, 2.5, 0].map((blur) => (
        <path key={blur} d={cityShadow} strokeWidth={blur} />
      ))}
    </g>
  )
}

/** Sombra de um carro, presa a ele: vale para qualquer direção. */
export function CarShadow({ place, half, side }: { place: Place; half: number; side: number }) {
  const base = (z: number) =>
    [
      [-half, -side],
      [half, -side],
      [half, side],
      [-half, side],
    ].map(([l, w]) => place(l, w, z))
  return (
    <polygon
      className="city__car-shadow"
      points={isoPoints(...hull([...base(0), ...base(0.3).map(dropped)]))}
    />
  )
}

/* ---- Paredes ---- */

interface WallShadeProps {
  on: Footprint
  from: number
  to: number
  /** Onde a sombra é mais forte: no pé da parede ou debaixo do beiral. */
  kind: 'foot' | 'eaves'
  sides?: ('left' | 'right')[]
}

/** Degradê numa parede. Desenhado em unidades dela, ele acompanha a inclinação da face. */
export function WallShade({ on, from, to, kind, sides = ['left', 'right'] }: WallShadeProps) {
  const { x0, x1, y0, y1 } = on
  return sides.map((side) => {
    const isLeft = side === 'left'
    const along = screen(isLeft ? [1, 0, 0] : [0, 1, 0])
    const origin = screen(isLeft ? [x0, y1, to] : [x1, y0, to])
    return (
      <rect
        key={side}
        fill={`url(#city-${kind})`}
        transform={`matrix(${[...along, 0, UNIT, ...origin].join(' ')})`}
        width={Number((isLeft ? x1 - x0 : y1 - y0).toFixed(3))}
        height={Number((to - from).toFixed(3))}
      />
    )
  })
}

/* ---- Asfalto ---- */

const TILE = 120

/** Brita do asfalto: pontos sorteados uma vez, num ladrilho que se repete. */
function specks(seed: number, amount: number) {
  const random = randomFrom(seed)
  const at = () => Math.round(random() * (TILE - 4) * 10) / 10 + 2
  return Array.from(
    { length: amount },
    () => `M${at()} ${at()}h${random() < 0.3 ? 1.8 : 0.9}`,
  ).join('')
}

const [light, dark] = [specks(3, 90), specks(8, 90)]

export function ShadeDefs() {
  return (
    <>
      <linearGradient id="city-foot" x2="0" y2="1">
        <stop offset="0" stopColor="var(--city-shadow)" stopOpacity="0" />
        <stop offset="0.6" stopColor="var(--city-shadow)" stopOpacity="0.12" />
        <stop offset="1" stopColor="var(--city-shadow)" stopOpacity="0.42" />
      </linearGradient>
      <linearGradient id="city-eaves" x2="0" y2="1">
        <stop offset="0" stopColor="var(--city-shadow)" stopOpacity="0.5" />
        <stop offset="1" stopColor="var(--city-shadow)" stopOpacity="0" />
      </linearGradient>
      <pattern id="city-grit" width={TILE} height={TILE} patternUnits="userSpaceOnUse">
        <path className="city__grit--light" d={light} />
        <path className="city__grit--dark" d={dark} />
      </pattern>
    </>
  )
}
