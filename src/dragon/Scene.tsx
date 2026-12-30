import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { PaperPattern } from '../components/PaperCut'
import { Marks } from '../sections/story/Bush'
import type { Dot } from '../sections/story/pencil'
import '../sections/story/pencil.css'
import { dragon as dragonFigure } from './dragonFigure'
import {
  arrow,
  bolt,
  CAVE,
  cave,
  claws,
  die,
  drawGround,
  FIRE,
  fire,
  fireBlocked,
  notes,
  parcel,
  pianoKey,
  runes,
  slash,
  smoke,
  snores,
} from './effects'
import { FigureView } from './FigureView'
import { heroes } from './heroes'
import { LAYOUTS, stagePoints, transformOf, type SceneLayout } from './sceneLayout'
import type { ClassId, DragonPose, Effect, HeroPose, Stage, StagePoints } from './types'
import './scene.css'

export interface SceneProps {
  hero: ClassId
  dragon: DragonPose
  pose: HeroPose
  /** O golpe que cruza a cena agora. */
  effect: Effect | null
  /** Muda a cada golpe, para o mesmo efeito poder tocar de novo. */
  beat: number
  onStage: (stage: Stage | null) => void
}

const NARROW = '(max-width: 47.99rem)'

function useNarrow() {
  const [narrow, setNarrow] = useState(() => window.matchMedia?.(NARROW).matches ?? false)
  useEffect(() => {
    const query = window.matchMedia?.(NARROW)
    if (!query) return
    const update = () => setNarrow(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return narrow
}

/** Tesouro, na caixa do dragão: x, y e escala de cada caixa, de trás para a frente. */
const PILE = [
  [612, 362, 1.05],
  [470, 352, 1.15],
  [548, 356, 1.2],
  [420, 426, 1.25],
  [508, 428, 1.3],
  [596, 430, 1.25],
  [360, 500, 1.3],
  [450, 501, 1.35],
  [540, 500, 1.35],
  [622, 502, 1.25],
  [236, 500, 1.1],
]

const Backdrop = memo(function Backdrop({ layout }: { layout: SceneLayout }) {
  const ground = useMemo(() => drawGround(layout.width, layout.ground), [layout])
  return (
    <>
      <defs>
        <PaperPattern id="battle-paper" tile={300} />
        <g id="battle-parcel">
          <Marks of={parcel} />
        </g>
      </defs>
      <g transform={transformOf(layout.dragon)}>
        <polygon points={CAVE} fill="url(#battle-paper)" />
        <Marks of={cave} />
      </g>
      <Marks of={ground} />
      <g transform={transformOf(layout.dragon)}>
        {PILE.map(([x, y, scale]) => (
          <use
            key={`${x}-${y}`}
            href="#battle-parcel"
            transform={`translate(${x} ${y}) scale(${scale})`}
          />
        ))}
      </g>
    </>
  )
})

const aim = (from: Dot, to: Dot) => ({
  length: Math.hypot(to[0] - from[0], to[1] - from[1]),
  angle: (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI,
})
const moved = ([x, y]: Dot, dx: number, dy: number): Dot => [x + dx, y + dy]
const shift = ([x, y]: Dot) => `translate(${x} ${y})`
/** Variáveis lidas pelas animações de scene.css. */
const vars = (values: Record<`--${string}`, string>) => values as CSSProperties

const RUNE_SPOTS: Dot[] = [
  [-22, -58],
  [34, -30],
  [30, 34],
]
/** Quanto do caminho até a cabeça cada nota anda, e o desvio dela. */
const NOTE_SPOTS = [
  { part: 0.25, drift: -20 },
  { part: 0.6, drift: 20 },
  { part: 0.95, drift: -20 },
]

function Blow({ effect, points, pose }: { effect: Effect; points: StagePoints; pose: HeroPose }) {
  const { mouth, hero, hand, chest } = points
  if (effect === 'fire') {
    const isBlocked = pose === 'block'
    const { length, angle } = aim(mouth, isBlocked ? moved(hero, 34, -8) : hero)
    return (
      <g
        transform={`${shift(mouth)} rotate(${angle}) scale(${length / FIRE} ${Math.max(length / FIRE, 0.7)})`}
      >
        <g className="blow__fire">
          <Marks of={isBlocked ? fireBlocked : fire} />
        </g>
      </g>
    )
  }
  if (effect === 'claw') {
    return (
      <g transform={shift(moved(hero, -26, 0))}>
        {claws.map((marks, index) => (
          <g key={index} className="blow__claw" style={vars({ '--wait': `${index * 70}ms` })}>
            <Marks of={marks} />
          </g>
        ))}
      </g>
    )
  }
  if (effect === 'slash') {
    return (
      <g transform={`${shift(moved(chest, -86, 0))} rotate(-12)`}>
        <g className="blow__slash">
          <Marks of={slash} />
        </g>
      </g>
    )
  }
  if (effect === 'arrow') {
    const { length, angle } = aim(hand, chest)
    return (
      <g transform={`${shift(chest)} rotate(${angle})`}>
        <g className="blow__arrow" style={vars({ '--from': `${-length}px` })}>
          <Marks of={arrow} />
        </g>
      </g>
    )
  }
  if (effect === 'bolt') {
    return RUNE_SPOTS.map(([dx, dy], index) => {
      const from = moved(hand, dx, dy)
      const to = moved(chest, 0, (index - 1) * 30)
      const { length, angle } = aim(from, to)
      return (
        <g key={index}>
          <g transform={shift(from)}>
            <g className="blow__rune">
              <Marks of={runes[index]} />
            </g>
          </g>
          <g transform={`${shift(to)} rotate(${angle})`}>
            <g
              className="blow__bolt"
              style={vars({ '--from': `${-length}px`, '--wait': `${140 + index * 80}ms` })}
            >
              <Marks of={bolt} />
            </g>
          </g>
        </g>
      )
    })
  }
  const head = moved(mouth, -20, -150)
  const { length } = aim(hand, head)
  const size = Math.min(1.35, Math.max(0.85, length / 230))
  return NOTE_SPOTS.map(({ part, drift }, index) => {
    // O desvio é para o lado do caminho, para as notas não se empilharem quando ele é em pé
    const dx = (head[0] - hand[0]) * part - ((head[1] - hand[1]) / length) * drift
    const dy = (head[1] - hand[1]) * part + ((head[0] - hand[0]) / length) * drift
    return (
      <g key={part} transform={`${shift(moved(hand, dx, dy))} scale(${size})`}>
        <g
          className="blow__note"
          style={vars({
            '--from-x': `${-dx}px`,
            '--from-y': `${-dy}px`,
            '--wait': `${(NOTE_SPOTS.length - 1 - index) * 60}ms`,
          })}
        >
          <Marks of={notes[index % 2]} />
        </g>
      </g>
    )
  })
}

/** Quando o golpe chega, em ms: é a hora do tranco. */
const LANDING: Record<Effect, number> = {
  fire: 260,
  claw: 120,
  slash: 160,
  arrow: 300,
  bolt: 420,
  song: 520,
}

/** A cena da luta. O chão, o fundo e os efeitos vêm aqui; as figuras têm os seus arquivos. */
export function Scene({ hero, dragon, pose, effect, beat, onStage }: SceneProps) {
  const layer = useRef<SVGGElement>(null)
  const shaken = useRef<SVGGElement>(null)
  const layout: SceneLayout = LAYOUTS[useNarrow() ? 'tall' : 'wide']
  const figure = heroes[hero]
  const points = useMemo(() => stagePoints(layout, dragonFigure, figure), [layout, figure])

  useEffect(() => {
    onStage(layer.current && { layer: layer.current, points })
    return () => onStage(null)
  }, [points, onStage])

  // Tranco: uma vez por golpe, sem remontar as figuras, que perderiam a passagem entre poses.
  useEffect(() => {
    if (!effect || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const side = effect === 'fire' || effect === 'claw' ? -1 : 1
    const jolt = shaken.current?.animate?.(
      [
        [0, 0],
        [9 * side, 3],
        [-6 * side, -2],
        [3 * side, 1],
        [0, 0],
      ].map(([x, y]) => ({
        transform: `translate(${x}px, ${y}px)`,
      })),
      { duration: 260, delay: LANDING[effect], easing: 'ease-out' },
    )
    return () => jolt?.cancel()
  }, [effect, beat])

  const isLying = dragon === 'asleep' || dragon === 'beaten'
  const aside = (who: 'dragon' | 'hero') => ({
    transform: `translateX(${isLying ? layout.lying[who] : 0}px)`,
  })

  return (
    <svg
      className="battle pencil"
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      aria-hidden="true"
      focusable="false"
    >
      <g ref={shaken}>
        <Backdrop layout={layout} />
        <g className="battle__aside" style={aside('dragon')}>
          <g className="battle__dragon" transform={transformOf(layout.dragon)}>
            <FigureView figure={dragonFigure} pose={dragon} />
            {dragon === 'asleep' &&
              snores.map((marks, index) => (
                <g key={index} transform={shift(layout.snore)}>
                  <g transform={`translate(${index * 30} ${index * -36})`}>
                    <g className="battle__snore" style={vars({ '--wait': `${index * 450}ms` })}>
                      <Marks of={marks} />
                    </g>
                  </g>
                </g>
              ))}
          </g>
        </g>
        <g transform={transformOf(layout.dragon)}>
          <g transform="translate(300 506)">
            <Marks of={die} />
          </g>
          <g transform="translate(566 508)">
            <Marks of={pianoKey} />
          </g>
        </g>
        <g className="battle__aside" style={aside('hero')}>
          <g className="battle__hero" data-pose={pose} transform={transformOf(layout.hero)}>
            <FigureView figure={figure} pose={pose} />
            {pose === 'down' && (
              <g transform="translate(-6 -78)">
                <g className="battle__smoke">
                  <Marks of={smoke} />
                </g>
              </g>
            )}
          </g>
        </g>
        {effect && (
          <g key={beat}>
            <Blow effect={effect} points={points} pose={pose} />
          </g>
        )}
        <g ref={layer} />
      </g>
    </svg>
  )
}
