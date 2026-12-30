import { useEffect, useEffectEvent, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Marks } from '../../sections/story/Bush'
import { type Dot, sketch } from '../../sections/story/pencil'
import type { ChallengeProps, ChallengeResult } from '../types'
import './challenge.css'
import './parry.css'

interface Round {
  /** Quanto o anel leva para fechar. */
  close: number
  /** Parada no meio do caminho, a finta. */
  feint: number
  /** Folga antes e depois do encontro. */
  before: number
  after: number
}

const ROUNDS: Round[] = [
  { close: 1150, feint: 0, before: 170, after: 90 },
  { close: 1000, feint: 0, before: 170, after: 90 },
  { close: 900, feint: 350, before: 130, after: 80 },
  { close: 720, feint: 0, before: 130, after: 80 },
]

const FAR = 150
const NEAR = 58
const CALM_WINDOW = 900
/** Um quadro mais longo que isto é aba escondida: o tempo parado não conta. */
const PAUSE = 250

/** Volta de lápis: retas curtas, e o fim passa um pouco do começo. */
const circle = (radius: number): Dot[] =>
  Array.from({ length: 22 }, (_, index) => {
    const angle = index * 0.305 - 2
    const reach = radius + index * 0.12
    return [Math.cos(angle) * reach, Math.sin(angle) * reach]
  })

const ring = (seed: number, radius: number) =>
  sketch(seed, (pencil) =>
    pencil.line(circle(radius), { strong: true, weight: 1.15, loose: false }),
  )

/** O anel redesenhado a cada passo, para o traço não afinar ao encolher. */
const STEP = 6
const SMALLEST = 42
const RINGS = Array.from({ length: Math.ceil((FAR - SMALLEST) / STEP) + 1 }, (_, index) =>
  ring(40 + (index % 3), SMALLEST + index * STEP),
)
const TARGET = ring(7, NEAR)

const ALERT = sketch(19, (pencil) => {
  pencil.plane(
    [
      [-13, -56],
      [14, -58],
      [6, 12],
      [-5, 13],
    ],
    3,
    { orange: true },
  )
  pencil.plane(
    [
      [-8, 26],
      [7, 24],
      [9, 39],
      [-7, 41],
    ],
    3,
    { orange: true },
  )
})

const radiusAt = (time: number, { close, feint }: Round) => {
  const hold = (close * 2) / 3
  const moving = time < hold ? time : Math.max(hold, time - feint)
  return FAR - ((FAR - NEAR) * moving) / close
}

/** Aparar: tocar quando o anel que encolhe encontra o anel fixo. */
export function Parry({ level, labels, hint, stage, calm, onCue, onDone }: ChallengeProps) {
  const moving = useRef<SVGPathElement>(null)
  const alert = useRef<SVGGElement>(null)
  const press = useRef<() => void>(undefined)
  const cue = useEffectEvent(onCue)
  const done = useEffectEvent(onDone)

  useEffect(() => {
    const round = ROUNDS[Math.min(level, ROUNDS.length - 1)]
    const meet = round.close + round.feint
    const opens = calm ? meet : meet - round.before
    const closes = calm ? meet + CALM_WINDOW : meet + round.after

    let last = performance.now()
    let start = last + 500 + Math.random() * 400
    let warned = false
    let finished = false
    let frame = 0

    const finish = (result: ChallengeResult) => {
      if (finished) return
      finished = true
      cancelAnimationFrame(frame)
      if (result.success) cue({ hero: 'block' })
      done(result)
    }

    const paint = (time: number) => {
      const isOpen = time >= opens
      if (calm) {
        alert.current?.setAttribute('visibility', isOpen ? 'visible' : 'hidden')
        return
      }
      const radius = Math.max(SMALLEST, radiusAt(time, round))
      const index = Math.min(RINGS.length - 1, Math.round((radius - SMALLEST) / STEP))
      const path = moving.current
      path?.setAttribute('d', RINGS[index][0].d)
      path?.setAttribute('transform', `scale(${radius / (SMALLEST + index * STEP)})`)
      path?.setAttribute('class', isOpen ? 'pencil__orange' : 'pencil__strong')
    }

    const tick = () => {
      const now = performance.now()
      if (now - last > PAUSE) start += now - last
      last = now
      const time = now - start
      if (time >= 0) {
        if (!warned) {
          warned = true
          cue({ dragon: 'inhale' })
        }
        paint(time)
      }
      if (time > closes) finish({ success: false, reason: 'late' })
      else frame = requestAnimationFrame(tick)
    }

    press.current = () => {
      const time = performance.now() - start
      // Antes do aviso, o toque é sobra da rodada anterior.
      if (time < 0) return
      if (time < opens) finish({ success: false, reason: 'early' })
      else if (time > closes) finish({ success: false, reason: 'late' })
      else finish({ success: true })
    }

    cue({ dragon: 'idle', hero: 'ready' })
    frame = requestAnimationFrame(tick)
    return () => {
      finished = true
      cancelAnimationFrame(frame)
    }
  }, [level, calm])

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
          <g className="parry" transform={`translate(${stage.points.hero.join(' ')})`}>
            {calm ? (
              <g ref={alert} visibility="hidden">
                <g transform="translate(0 -200) scale(1.7)">
                  <Marks of={ALERT} />
                </g>
              </g>
            ) : (
              <>
                <Marks of={TARGET} />
                <path ref={moving} />
              </>
            )}
          </g>,
          stage.layer,
        )}
    </div>
  )
}
