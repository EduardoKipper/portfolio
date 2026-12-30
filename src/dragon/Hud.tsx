import { Marks } from '../sections/story/Bush'
import { sketch, type Dot } from '../sections/story/pencil'
import '../sections/story/pencil.css'
import './hud.css'

const HEARTS = 3
const SCALES = 4

const HEART: Dot[] = [
  [16, 28],
  [4, 15],
  [4, 7],
  [10, 3],
  [16, 9],
  [23, 3],
  [29, 8],
  [28, 16],
]
const SCALE: Dot[] = [
  [4, 4],
  [16, 7],
  [28, 4],
  [28, 17],
  [16, 29],
  [4, 17],
]

const heart = sketch(401, (pencil) => {
  pencil.plane(HEART, 3, { orange: true, edge: 1.1 })
})
/** Coração perdido: o contorno em pedaços, com a rachadura no meio. */
const lostHeart = sketch(402, (pencil) => {
  pencil.line(
    [
      [12, 24],
      [4, 15],
      [4, 7],
      [10, 3],
      [14, 7],
    ],
    { weight: 0.8 },
  )
  pencil.line(
    [
      [20, 6],
      [23, 3],
      [29, 8],
      [28, 16],
      [19, 25],
    ],
    { weight: 0.8 },
  )
  pencil.line(
    [
      [16, 10],
      [13, 15],
      [18, 18],
      [15, 23],
    ],
    { weight: 0.7 },
  )
})
const scale = sketch(403, (pencil) => {
  pencil.plane(SCALE, 4)
  pencil.line([...SCALE, SCALE[0]], { weight: 0.9, loose: false })
})
const lostScale = sketch(404, (pencil) => {
  pencil.line([...SCALE, SCALE[0]], { weight: 0.8 })
})

interface GaugeProps {
  kind: 'hearts' | 'scales'
  left: number
  total: number
  label: string
}

function Gauge({ kind, left, total, label }: GaugeProps) {
  const [full, lost] = kind === 'hearts' ? [heart, lostHeart] : [scale, lostScale]
  return (
    <span className="hud__gauge" role="img" aria-label={label}>
      {Array.from({ length: total }, (_, index) => (
        <svg key={index} className="hud__mark pencil" viewBox="0 0 32 32" aria-hidden="true">
          <Marks of={index < left ? full : lost} />
        </svg>
      ))}
    </span>
  )
}

interface HudProps {
  hearts: number
  scales: number
  hero: string
  dragon: string
  /** Textos para leitor de tela. */
  heroLabel: string
  dragonLabel: string
}

/** Placar: a classe e os corações de um lado, o dragão e as escamas do outro. */
export function Hud({ hearts, scales, hero, dragon, heroLabel, dragonLabel }: HudProps) {
  return (
    <div className="hud">
      <div className="hud__side">
        <span className="hud__name">{hero}</span>
        <Gauge kind="hearts" left={hearts} total={HEARTS} label={heroLabel} />
      </div>
      <div className="hud__side hud__side--dragon">
        <span className="hud__name">{dragon}</span>
        <Gauge kind="scales" left={scales} total={SCALES} label={dragonLabel} />
      </div>
    </div>
  )
}
