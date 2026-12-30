import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Marks } from '../../sections/story/Bush'
import { sketch, type Dot, type Pencil } from '../../sections/story/pencil'
import { playSound, RUNE_SOUNDS } from '../sounds'
import type { ChallengeProps } from '../types'
import './runes.css'

const LENGTHS = [3, 4, 4, 5]
const LEAD = 600
const LIT = 460
const GAP = 140
/** Tempo do pavio: por runa e de folga. */
const FUSE_EACH = 1500
const FUSE_EXTRA = 1200
/** Quem prefere menos movimento tem mais tempo em tudo. */
const CALM_SLOWER = 1.5
const CALM_STEPS = 8
/** Pausa para ver a última runa acesa antes do golpe. */
const AFTERGLOW = 260

const STONES: Dot[][] = [
  [
    [12, 30],
    [28, 10],
    [66, 7],
    [88, 26],
    [92, 66],
    [76, 90],
    [30, 92],
    [9, 70],
  ],
  [
    [9, 24],
    [36, 8],
    [72, 11],
    [91, 34],
    [88, 74],
    [66, 92],
    [22, 88],
    [11, 60],
  ],
  [
    [14, 20],
    [48, 7],
    [82, 14],
    [92, 48],
    [84, 82],
    [50, 93],
    [18, 86],
    [8, 52],
  ],
  [
    [10, 36],
    [22, 13],
    [60, 8],
    [86, 20],
    [91, 58],
    [80, 87],
    [40, 93],
    [14, 78],
  ],
]

const close = (dots: Dot[]) => [...dots, dots[0]]

/** Chama, cristal, raio e lua, só com retas. */
const SIGNS: Dot[][][] = [
  [
    close([
      [50, 24],
      [68, 50],
      [61, 74],
      [39, 74],
      [32, 50],
    ]),
    [
      [50, 72],
      [43, 58],
      [52, 46],
    ],
  ],
  [
    close([
      [50, 23],
      [70, 49],
      [50, 77],
      [30, 49],
    ]),
    [
      [30, 49],
      [70, 49],
    ],
    [
      [50, 23],
      [50, 77],
    ],
  ],
  [
    close([
      [58, 22],
      [33, 54],
      [48, 54],
      [41, 78],
      [68, 43],
      [52, 43],
    ]),
  ],
  [
    close([
      [59, 23],
      [38, 31],
      [29, 50],
      [38, 69],
      [59, 77],
      [47, 62],
      [46, 38],
    ]),
  ],
]

const drawSign = (pencil: Pencil, sign: number, orange: boolean) =>
  SIGNS[sign].forEach((path) =>
    pencil.line(path, { orange, strong: !orange, weight: orange ? 1.3 : 1.1, loose: false }),
  )

const stones = STONES.map((corners, index) => ({
  body: sketch(40 + index, (pencil) => {
    pencil.plane(corners, 1)
    // Lado da sombra
    pencil.plane([corners[4], corners[5], corners[6], [64, 84], [80, 66]], 2, { edge: 0 })
  }),
  glow: sketch(50 + index, (pencil) => pencil.plane(corners, 2, { orange: true })),
  sign: sketch(60 + index, (pencil) => drawSign(pencil, index, false)),
  litSign: sketch(70 + index, (pencil) => drawSign(pencil, index, true)),
}))

const rope = sketch(80, (pencil) => {
  pencil.line(
    [
      [2, 12],
      [90, 9],
      [190, 14],
      [300, 10],
      [398, 12],
    ],
    { strong: true },
  )
  pencil.line([
    [2, 17],
    [90, 14],
    [190, 19],
    [300, 15],
    [398, 17],
  ])
  for (let x = 8; x < 394; x += 13)
    pencil.line(
      [
        [x, 18],
        [x + 6, 10],
      ],
      { weight: 0.7 },
    )
})

const spark = sketch(81, (pencil) => {
  const rays: Dot[] = [
    [0, -13],
    [10, -8],
    [13, 2],
    [8, 11],
    [-4, 13],
    [-11, 5],
    [-9, -8],
  ]
  rays.forEach(([x, y]) =>
    pencil.line(
      [
        [18 + x * 0.35, 18 + y * 0.35],
        [18 + x, 18 + y],
      ],
      { orange: true },
    ),
  )
})

function drawSequence(level: number) {
  const list: number[] = []
  while (list.length < (LENGTHS[level] ?? 5)) {
    const next = Math.floor(Math.random() * 4)
    if (next !== list[list.length - 1]) list.push(next)
  }
  return list
}

/** Feiticeiro: ver a sequência de runas e repetir antes de o pavio acabar. */
export function Runes({ level, labels, hint, stage, calm, onCue, onDone }: ChallengeProps) {
  const [sequence] = useState(() => drawSequence(level))
  const [phase, setPhase] = useState<'watch' | 'play' | 'over'>('watch')
  const [lit, setLit] = useState<number | null>(null)
  const [spoken, setSpoken] = useState('')
  const step = useRef(0)
  const playing = useRef(false)
  const over = useRef(false)
  const timers = useRef<number[]>([])
  const fuse = useRef<HTMLDivElement>(null)

  const later = (action: () => void, time: number) => {
    timers.current.push(window.setTimeout(action, time))
  }

  const finish = (result: Parameters<typeof onDone>[0], pause = AFTERGLOW) => {
    if (over.current) return
    over.current = true
    playing.current = false
    setPhase('over')
    later(() => onDone(result), pause)
  }

  const press = (rune: number) => {
    if (!playing.current) return
    setLit(rune)
    if (rune !== sequence[step.current]) {
      playSound('fizzle')
      finish({ success: false, reason: 'miss' })
      return
    }
    playSound(RUNE_SOUNDS[rune])
    step.current += 1
    if (step.current === sequence.length) {
      onCue({ hero: 'attack' })
      finish({ success: true })
      return
    }
    const count = step.current
    later(() => {
      if (step.current === count) setLit(null)
    }, 240)
  }

  const begin = useEffectEvent(() => {
    onCue({ hero: 'ready', dragon: 'idle' })
    setSpoken(sequence.map((rune) => labels[rune]).join(', '))
  })
  const show = useEffectEvent((index: number) => {
    setLit(sequence[index])
    playSound(RUNE_SOUNDS[sequence[index]])
  })
  const startTurn = useEffectEvent(() => {
    playing.current = true
    setPhase('play')
    onCue({ dragon: 'inhale' })
  })
  const burnOut = useEffectEvent(() => finish({ success: false, reason: 'late' }, 0))
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    const rune = ['1', '2', '3', '4'].indexOf(event.key)
    if (rune >= 0) press(rune)
  })

  useEffect(() => {
    const slower = calm ? CALM_SLOWER : 1
    const list = timers.current
    let frame = 0
    const beat = (LIT + GAP) * slower
    const wait = (action: () => void, time: number) => list.push(window.setTimeout(action, time))
    wait(() => begin(), 0)
    sequence.forEach((_, index) => {
      wait(() => show(index), LEAD + index * beat)
      wait(() => setLit(null), LEAD + index * beat + LIT * slower)
    })
    wait(
      () => {
        startTurn()
        const start = performance.now()
        const total = (sequence.length * FUSE_EACH + FUSE_EXTRA) * slower
        const burn = () => {
          if (over.current) return
          const left = Math.max(0, 1 - (performance.now() - start) / total)
          const shown = calm ? Math.ceil(left * CALM_STEPS) / CALM_STEPS : left
          fuse.current?.style.setProperty('--left', String(shown))
          if (left === 0) burnOut()
          else frame = requestAnimationFrame(burn)
        }
        burn()
      },
      LEAD + sequence.length * beat,
    )
    window.addEventListener('keydown', onKey)
    return () => {
      list.forEach((timer) => window.clearTimeout(timer))
      list.length = 0
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKey)
    }
  }, [calm, sequence])

  const hand = stage?.points.hand
  return (
    <div className="challenge runes" data-phase={phase}>
      <p className="challenge__hint">{hint}</p>
      <div className="runes__fuse" ref={fuse} aria-hidden="true">
        <div className="runes__rope">
          <svg className="pencil" width="400" height="28" viewBox="0 0 400 28">
            <Marks of={rope} />
          </svg>
        </div>
        <svg className="runes__spark pencil" width="36" height="36" viewBox="0 0 36 36">
          <Marks of={spark} />
        </svg>
      </div>
      <div className="runes__stones">
        {stones.map((stone, index) => (
          <button
            key={index}
            type="button"
            className="runes__stone"
            data-lit={lit === index || undefined}
            aria-disabled={phase !== 'play'}
            autoFocus={index === 0}
            onPointerDown={(event) => event.button === 0 && press(index)}
            onClick={(event) => event.detail === 0 && press(index)}
          >
            <svg className="pencil" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
              <Marks of={stone.body} />
              <g className="runes__off">
                <Marks of={stone.sign} />
              </g>
              <g className="runes__on">
                <Marks of={stone.glow} />
                <Marks of={stone.litSign} />
              </g>
            </svg>
            <span className="runes__name">
              <span aria-hidden="true">{index + 1} </span>
              {labels[index]}
            </span>
          </button>
        ))}
      </div>
      <p className="visually-hidden" aria-live="assertive">
        {spoken}
      </p>
      {stage &&
        hand &&
        lit !== null &&
        createPortal(
          <g transform={`translate(${hand[0] - 34} ${hand[1] - 110})`}>
            <Marks of={stones[lit].litSign} />
          </g>,
          stage.layer,
        )}
    </div>
  )
}
