import { useEffect, useEffectEvent, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Marks } from '../../sections/story/Bush'
import { type Dot, sketch } from '../../sections/story/pencil'
import type { ChallengeProps, ChallengeResult, StagePoints } from '../types'
import './challenge.css'
import './aim.css'

interface Round {
  /** Tempo de uma subida e uma descida. */
  period: number
  /** Distância vertical que ainda acerta. */
  reach: number
}

const ROUNDS: Round[] = [
  { period: 2300, reach: 40 },
  { period: 2000, reach: 36 },
  { period: 1700, reach: 32 },
  { period: 1450, reach: 28 },
]

/** Meia altura do vaivém. */
const SWING = 130
/** Quanto as pontas do arco se afastam do dragão. */
const BEND = 24
const LIMIT = 6000
/** Sem movimento, a mira aparece em cinco lugares; o alvo é o terceiro. */
const STOPS = [-130, 72, 0, 130, -72]
const STOP_TIME = 800
const CALM_LIMIT = 10_000
/** Um quadro mais longo que isto é aba escondida: o tempo parado não conta. */
const PAUSE = 250

const SIGHT_RADIUS = 19

const arc = (radius: number, from: number, to: number, steps: number): Dot[] =>
  Array.from({ length: steps + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / steps
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  })

const SIGHT = sketch(11, (pencil) => {
  pencil.line(arc(SIGHT_RADIUS, -2, 4.45, 18), { strong: true, loose: false })
  for (const [x, y] of [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]) {
    pencil.line(
      [
        [x * 8, y * 8],
        [x * 31, y * 31],
      ],
      { strong: true, loose: false },
    )
  }
})

/** Alvo tracejado, do tamanho exato da folga de cada rodada. */
const TARGETS = ROUNDS.map(({ reach }, index) =>
  sketch(23 + index, (pencil) => {
    const dashes = 10
    for (let dash = 0; dash < dashes; dash += 1) {
      const from = (dash / dashes) * Math.PI * 2
      pencil.line(arc(reach, from, from + 0.36, 2), { orange: true, weight: 0.8, loose: false })
    }
  }),
)

/** Altura da mira em relação ao alvo. */
const offsetAt = (time: number, period: number, calm: boolean) =>
  calm
    ? STOPS[Math.floor(time / STOP_TIME) % STOPS.length]
    : -SWING * Math.cos((time / period) * Math.PI * 2)

const sightAt = ([x, y]: Dot, offset: number): Dot => [x - BEND * (offset / SWING) ** 2, y + offset]

/** Mirar: soltar a flecha quando a mira passa pela escama que falta. */
export function Aim({ level, labels, hint, stage, calm, onCue, onDone }: ChallengeProps) {
  const sight = useRef<SVGGElement>(null)
  const path = useRef<SVGLineElement>(null)
  const points = useRef<StagePoints>(undefined)
  const press = useRef<() => void>(undefined)
  const cue = useEffectEvent(onCue)
  const done = useEffectEvent(onDone)
  const index = Math.min(level, ROUNDS.length - 1)

  useEffect(() => {
    points.current = stage?.points
  }, [stage])

  useEffect(() => {
    const { period, reach } = ROUNDS[index]
    const limit = calm ? CALM_LIMIT : LIMIT
    let start = performance.now()
    let last = start
    let finished = false
    let frame = 0

    const finish = (result: ChallengeResult) => {
      if (finished) return
      finished = true
      cancelAnimationFrame(frame)
      done(result)
    }

    const paint = (offset: number) => {
      if (!points.current) return
      const { chest, hand } = points.current
      const [x, y] = sightAt(chest, offset)
      sight.current?.setAttribute('transform', `translate(${x} ${y})`)
      sight.current?.setAttribute('visibility', 'visible')
      // A linha para na borda da mira.
      const long = Math.hypot(x - hand[0], y - hand[1]) || 1
      const part = Math.max(0, 1 - (SIGHT_RADIUS + 16) / long)
      path.current?.setAttribute('x2', String(hand[0] + (x - hand[0]) * part))
      path.current?.setAttribute('y2', String(hand[1] + (y - hand[1]) * part))
    }

    const tick = () => {
      const now = performance.now()
      if (now - last > PAUSE) start += now - last
      last = now
      const time = now - start
      paint(offsetAt(time, period, calm))
      if (time > limit) finish({ success: false, reason: 'late' })
      else frame = requestAnimationFrame(tick)
    }

    press.current = () => {
      if (finished) return
      const offset = offsetAt(performance.now() - start, period, calm)
      paint(offset)
      cue({ hero: 'attack' })
      if (Math.abs(offset) > reach) finish({ success: false, reason: 'miss' })
      // O primeiro tiro é o furtivo: o dragão ainda não viu ninguém.
      else finish(level === 0 ? { success: true, power: 2 } : { success: true })
    }

    cue({ dragon: 'idle', hero: 'ready' })
    frame = requestAnimationFrame(tick)
    return () => {
      finished = true
      cancelAnimationFrame(frame)
    }
  }, [index, level, calm])

  return (
    <div className="challenge">
      <p className="challenge__hint">{hint}</p>
      <button
        type="button"
        className="button button--primary button--large challenge__action"
        autoFocus
        onPointerDown={(event) => {
          if (!event.button) press.current?.()
        }}
        onKeyDown={(event) => {
          if (event.repeat) event.preventDefault()
        }}
        onClick={(event) => {
          // O toque já contou no pointerdown; aqui só teclado e leitor de tela.
          if (event.detail === 0) press.current?.()
        }}
      >
        {labels[0]}
      </button>
      {stage &&
        createPortal(
          <g className="aim">
            <g className="aim__target" transform={`translate(${stage.points.chest.join(' ')})`}>
              <Marks of={TARGETS[index]} />
            </g>
            <line
              ref={path}
              className="aim__path"
              x1={stage.points.hand[0]}
              y1={stage.points.hand[1]}
              x2={stage.points.hand[0]}
              y2={stage.points.hand[1]}
            />
            <g ref={sight} className="aim__sight" visibility="hidden">
              <Marks of={SIGHT} />
            </g>
          </g>,
          stage.layer,
        )}
    </div>
  )
}
