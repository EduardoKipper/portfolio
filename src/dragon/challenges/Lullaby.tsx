import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { playNote, unlockSound } from '../../lib/pianoSound'
import { Marks } from '../../sections/story/Bush'
import { sketch, type Dot, type Pencil } from '../../sections/story/pencil'
import { isMuted } from '../sounds'
import type { ChallengeProps } from '../types'
import './lullaby.css'

interface Note {
  midi: number
  /** Trilha, da mais grave (0) à mais aguda (3). */
  lane: number
  /** Em tempos, desde a primeira nota. */
  beat: number
}

const phrase = (...notes: [midi: number, lane: number, beat: number][]): Note[] =>
  notes.map(([midi, lane, beat]) => ({ midi, lane, beat }))

/** Canção de Ninar de Brahms (op. 49 n. 4, domínio público), uma frase por rodada. */
const PHRASES = [
  phrase([64, 0, 0], [64, 0, 1], [67, 2, 2], [64, 0, 5], [64, 0, 6], [67, 2, 8]),
  phrase([64, 0, 0], [67, 1, 1], [72, 3, 2], [71, 3, 4], [69, 2, 7], [69, 2, 8], [67, 1, 10]),
  phrase([62, 0, 0], [64, 1, 1], [65, 2, 2], [62, 0, 4], [62, 0, 6], [64, 1, 7], [65, 2, 8]),
  phrase([62, 0, 0], [65, 1, 1], [71, 3, 2], [69, 2, 3], [67, 1, 4], [71, 3, 6], [72, 3, 8]),
]

const BEAT = 430
const LEAD = 1400
const WINDOW = 170
/** Toque adiantado até aqui gasta a nota: apertar tudo sem parar não ganha. */
const EARLY = 340
const CALM_WINDOW = 700
const CALM_GAP = 180
const AFTERGLOW = 320
const KEYS = ['1234', 'dfjk']

const HEIGHT = 168
const LINE_X = 70
/** Unidades do desenho por milissegundo. */
const SPEED = 0.25
const laneY = (lane: number) => 144 - lane * 38

const HEAD: Dot[] = [
  [-11, 3],
  [-8, -4],
  [0, -8],
  [9, -7],
  [11, -1],
  [7, 6],
  [-1, 9],
  [-9, 8],
]
const drawNote = (pencil: Pencil, orange: boolean) => {
  pencil.line(
    [
      [9, -2],
      [10, -20],
      [9, -36],
    ],
    { orange, strong: !orange, loose: false },
  )
  pencil.line(
    [
      [9, -36],
      [16, -29],
      [18, -21],
    ],
    { orange, strong: !orange, loose: false },
  )
  pencil.plane(HEAD, orange ? 3 : 4, { orange, edge: orange ? 1 : 0 })
}
const inkNote = sketch(90, (pencil) => drawNote(pencil, false))
const orangeNote = sketch(91, (pencil) => drawNote(pencil, true))

const staff = sketch(92, (pencil) => {
  for (let lane = 0; lane < 4; lane += 1) {
    const y = laneY(lane)
    pencil.line(
      [
        [34, y],
        [180, y + 1],
        [340, y - 1],
        [500, y + 1],
        [640, y],
      ],
      { loose: false },
    )
  }
})
const target = sketch(93, (pencil) => {
  pencil.line(
    [
      [LINE_X, 8],
      [LINE_X + 1, 80],
      [LINE_X, 162],
    ],
    { strong: true, weight: 1.5 },
  )
})

type NoteState = 'hit' | 'missed' | 'now'

/** Bardo: tocar cada nota quando ela chega ao traço, até o dragão ficar com sono. */
export function Lullaby({ level, labels, hint, stage, calm, onCue, onDone }: ChallengeProps) {
  const notes = PHRASES[level] ?? PHRASES[3]
  // A primeira frase ainda ensina o jogo, e a última é a mais apertada: as duas perdoam mais.
  const allowed = level === 0 || level >= 3 ? 2 : 1
  const [states, setStates] = useState<(NoteState | undefined)[]>([])
  const [down, setDown] = useState<{ lane: number; good: boolean } | null>(null)
  const judged = useRef<(NoteState | undefined)[]>([])
  const start = useRef<number | null>(null)
  const over = useRef(false)
  const timers = useRef<number[]>([])
  const moving = useRef<(SVGGElement | null)[]>([])

  /** Instante da nota, desde o começo; com menos movimento, o começo da janela dela. */
  const timeOf = (index: number) =>
    LEAD + (calm ? index * (CALM_WINDOW + CALM_GAP) : notes[index].beat * BEAT)

  const judge = (index: number, state: NoteState) => {
    judged.current[index] = state
    setStates([...judged.current])
    if (state === 'now' || over.current) return
    const hits = judged.current.filter((item) => item === 'hit').length
    const missed = judged.current.filter((item) => item === 'missed').length
    if (state === 'hit' && hits === Math.ceil(notes.length / 2)) onCue({ dragon: 'drowsy' })
    if (missed <= allowed && hits + missed < notes.length) return
    over.current = true
    const result =
      missed <= allowed ? { success: true } : { success: false, reason: 'miss' as const }
    timers.current.push(window.setTimeout(() => onDone(result), AFTERGLOW))
  }

  const press = (lane: number) => {
    if (over.current || start.current === null) return
    const now = performance.now() - start.current
    const isOpen = (index: number) =>
      judged.current[index] === undefined || judged.current[index] === 'now'
    const index = notes.findIndex((note, item) => note.lane === lane && isOpen(item))
    const late = index < 0 ? -Infinity : now - timeOf(index)
    const good = calm ? late >= 0 && late <= CALM_WINDOW : Math.abs(late) <= WINDOW
    const nearest = index < 0 ? notes.find((note) => note.lane === lane) : notes[index]
    // Fora do tempo, a mesma nota sai meio tom abaixo
    if (!isMuted()) playNote((nearest?.midi ?? 60 + lane * 4) - (good ? 0 : 1))
    setDown({ lane, good })
    timers.current.push(window.setTimeout(() => setDown(null), 160))
    if (good) judge(index, 'hit')
    else if (!calm && late < 0 && late >= -EARLY) judge(index, 'missed')
  }

  const begin = useEffectEvent(() => onCue({ hero: 'attack', dragon: 'idle' }))
  const advance = useEffectEvent((now: number) => {
    notes.forEach((_, index) => {
      const late = now - timeOf(index)
      const state = judged.current[index]
      if (!calm) {
        const x = LINE_X - late * SPEED
        // A nota tocada fica no traço; as outras seguem
        if (state !== 'hit') {
          moving.current[index]?.setAttribute(
            'transform',
            `translate(${x} ${laneY(notes[index].lane)})`,
          )
        }
      }
      if (over.current || state === 'hit' || state === 'missed') return
      if (late > (calm ? CALM_WINDOW : WINDOW)) judge(index, 'missed')
      else if (calm && late >= 0 && state !== 'now') judge(index, 'now')
    })
  })
  const onKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
    const lane = Math.max(...KEYS.map((keys) => keys.indexOf(event.key.toLowerCase())))
    if (lane >= 0 && event.key.length === 1) press(lane)
  })

  useEffect(() => {
    const list = timers.current
    const from = performance.now()
    start.current = from
    begin()
    let frame = requestAnimationFrame(function tick() {
      advance(performance.now() - from)
      frame = requestAnimationFrame(tick)
    })
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(frame)
      list.forEach((timer) => window.clearTimeout(timer))
      list.length = 0
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const turn = calm ? notes[states.indexOf('now')]?.lane : undefined
  return (
    <div className="challenge lullaby">
      <p className="challenge__hint">{hint}</p>
      <svg
        className="lullaby__staff pencil"
        viewBox={`0 0 640 ${HEIGHT}`}
        preserveAspectRatio="xMinYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <Marks of={staff} />
        {!calm && <Marks of={target} />}
        {labels.map((_, lane) => (
          <text key={lane} className="lullaby__number" x="16" y={laneY(lane) + 7}>
            {lane + 1}
          </text>
        ))}
        {notes.map((note, index) => (
          <g
            key={index}
            ref={(node) => {
              moving.current[index] = node
            }}
            className="lullaby__note"
            data-state={states[index]}
            transform={`translate(${calm ? 90 + index * 36 : LINE_X + (LEAD + note.beat * BEAT) * SPEED} ${laneY(note.lane)})`}
          >
            <Marks of={states[index] === 'hit' || states[index] === 'now' ? orangeNote : inkNote} />
          </g>
        ))}
      </svg>
      <div className="lullaby__keys">
        {labels.map((label, lane) => (
          <button
            key={lane}
            type="button"
            className="lullaby__key"
            data-turn={turn === lane || undefined}
            data-down={down?.lane === lane ? (down.good ? 'good' : 'off') : undefined}
            autoFocus={lane === 0}
            onPointerDown={(event) => event.button === 0 && press(lane)}
            // No celular o navegador só libera o som ao soltar o dedo
            onPointerUp={unlockSound}
            onClick={(event) => event.detail === 0 && press(lane)}
          >
            <span className="lullaby__digit" aria-hidden="true">
              {lane + 1}
            </span>
            {label}
          </button>
        ))}
      </div>
      {stage &&
        createPortal(
          states.map((state, index) => {
            if (state !== 'hit') return null
            // As notas certas vão se juntando num arco, do alaúde até o dragão
            const part = (index + 1) / (notes.length + 1)
            const { hand, mouth } = stage.points
            const x = hand[0] + (mouth[0] - hand[0]) * part
            const y = hand[1] + (mouth[1] - hand[1]) * part - Math.sin(part * Math.PI) * 60
            return (
              <g key={index} transform={`translate(${x} ${y})`}>
                <Marks of={orangeNote} />
              </g>
            )
          }),
          stage.layer,
        )}
    </div>
  )
}
