import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'
import { playNote, unlockSound } from '../lib/pianoSound'
import { Drawing, KeyPieces, Marks, Piece, WhiteKey } from './keyDrawing'
import { useKeyId } from './keyId'
import { cheek, EDGE, felt, pianoBlack, rail, STAND, stand } from './keyShapes'
import './Piano.css'

interface PianoProps {
  label: string
  hint: string
}

const firstMidi = 60 // C4
const lastMidi = 83 // B5
const lastNarrowMidi = 76 // E5: no celular o teclado termina aqui (Piano.css esconde o resto)

const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']

/** Desvio de cada tecla preta em relação à divisa das brancas, em larguras de tecla branca. */
const blackOffsets: Record<string, number> = {
  'C♯': -0.1,
  'D♯': 0.1,
  'F♯': -0.14,
  'G♯': 0,
  'A♯': 0.14,
}

/** Teclas do computador, em semitons a partir do C4: a fileira do meio imita as brancas. */
const shortcuts = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k']

interface PianoKey {
  midi: number
  name: string
  black: boolean
  /** Posição da tecla preta, contada em teclas brancas a partir da esquerda. */
  position: number
  shortcut?: string
}

function buildKeys(): PianoKey[] {
  const keys: PianoKey[] = []
  let whites = 0
  for (let midi = firstMidi; midi <= lastMidi; midi += 1) {
    const note = noteNames[midi % 12]
    const black = note in blackOffsets
    keys.push({
      midi,
      name: `${note}${Math.floor(midi / 12) - 1}`,
      black,
      position: whites + (blackOffsets[note] ?? 0),
      shortcut: shortcuts[midi - firstMidi]?.toUpperCase(),
    })
    if (!black) whites += 1
  }
  return keys
}

const keys = buildKeys()

function midiFrom(element: Element | null): number | null {
  const key = element?.closest<HTMLElement>('[data-midi]')
  return key ? Number(key.dataset.midi) : null
}

/** Peças que só o piano usa: teclas pretas, laterais, feltro e a régua comprida do corpo. */
function PianoPieces({ id }: { id: string }) {
  const { width, height, marks, shadow, lit } = pianoBlack
  return (
    <KeyPieces id={id}>
      <Piece id={`${id}b`} width={width} height={height} marks={marks} />
      <Piece id={`${id}s`} width={width} height={height} marks={shadow} />
      <Piece id={`${id}l`} width={width} height={height} marks={lit} />
      <Piece id={`${id}c`} width={20} height={EDGE} marks={cheek} />
      <Piece id={`${id}f`} width={1200} height={8} marks={felt} />
      <Piece id={`${id}t`} width={1200} height={8} marks={rail} />
    </KeyPieces>
  )
}

/** Corpo do piano acima das teclas: a tampa em poucas linhas, a estante com a partitura e o feltro. */
function PianoBody({ id }: { id: string }) {
  return (
    <div className="piano__body" aria-hidden="true">
      <Drawing className="piano__lid">
        <rect className="piano__front" y="20" width="100%" />
        <rect
          x="68%"
          y="100%"
          width="32%"
          height="16"
          transform="translate(0 -23)"
          fill={`url(#${id}h)`}
        />
        <use href={`#${id}t`} y="16" width="100%" height="8" />
        <use href={`#${id}r1`} x="4%" y="28" width="30%" height="8" opacity="0.6" />
        <use href={`#${id}r0`} x="71%" y="29" width="25%" height="8" opacity="0.6" />
        <use href={`#${id}f`} y="100%" width="100%" height="8" transform="translate(0 -8)" />
      </Drawing>
      <Drawing className="piano__stand" viewBox={`0 0 ${STAND.width} ${STAND.height}`}>
        <Marks marks={stand} />
      </Drawing>
    </div>
  )
}

function BlackKey({ id }: { id: string }) {
  return (
    <Drawing className="piano__block">
      <use className="piano__shadow" href={`#${id}s`} width="100%" height="100%" />
      <use href={`#${id}b`} width="100%" height="100%" />
      <use className="piano__lit" href={`#${id}l`} width="100%" height="100%" />
    </Drawing>
  )
}

/** Piano tocável por mouse, toque e teclado. É uma única parada de Tab; as setas mudam a tecla. */
export function Piano({ label, hint }: PianoProps) {
  const hintId = useId()
  const id = useKeyId()
  const keyboardRef = useRef<HTMLDivElement>(null)
  const [activeMidi, setActiveMidi] = useState(firstMidi)
  // Cada dedo, mouse ou tecla do computador segura no máximo uma nota: origem → nota.
  const heldRef = useRef(new Map<string, number>())
  const [pressed, setPressed] = useState<ReadonlySet<number>>(new Set())
  const flashTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(flashTimer.current), [])

  // Se a tela encolher com o foco numa tecla que sumiu, a parada de Tab volta para o C4.
  useEffect(() => {
    const keyboard = keyboardRef.current
    if (!keyboard || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      setActiveMidi((midi) => (midi > lastNarrowMidi && !isVisible(midi) ? firstMidi : midi))
    })
    observer.observe(keyboard)
    return () => observer.disconnect()
  }, [])

  function keyElement(midi: number) {
    return keyboardRef.current?.querySelector<HTMLElement>(`[data-midi="${midi}"]`) ?? null
  }

  function isVisible(midi: number) {
    const element = keyElement(midi)
    return element !== null && getComputedStyle(element).display !== 'none'
  }

  function focusKey(midi: number) {
    setActiveMidi(midi)
    keyElement(midi)?.focus({ preventScroll: true })
  }

  function press(source: string, midi: number) {
    if (heldRef.current.get(source) === midi) return
    heldRef.current.set(source, midi)
    setPressed(new Set(heldRef.current.values()))
    playNote(midi)
  }

  function release(source: string) {
    if (!heldRef.current.delete(source)) return
    setPressed(new Set(heldRef.current.values()))
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    const midi = midiFrom(event.target as Element)
    if (midi === null) return
    // Com a captura, soltar fora do piano também conta e nenhuma tecla fica presa.
    event.currentTarget.setPointerCapture?.(event.pointerId)
    // O Safari não foca botões no clique; sem o foco, as letras não tocariam em seguida.
    focusKey(midi)
    press(`pointer-${event.pointerId}`, midi)
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const source = `pointer-${event.pointerId}`
    if (!heldRef.current.has(source)) return
    const target = document.elementFromPoint(event.clientX, event.clientY)
    const midi = keyboardRef.current?.contains(target) ? midiFrom(target) : null
    if (midi !== null) press(source, midi)
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (event.type === 'pointerup') unlockSound()
    release(`pointer-${event.pointerId}`)
  }

  /** Leitores de tela acionam o botão com um clique sem ponteiro (detail 0). */
  function handleClick(event: MouseEvent<HTMLDivElement>) {
    const midi = midiFrom(event.target as Element)
    if (event.detail !== 0 || midi === null) return
    release('click')
    press('click', midi)
    window.clearTimeout(flashTimer.current)
    flashTimer.current = window.setTimeout(() => release('click'), 200)
  }

  function moveFocus(key: string): boolean {
    const visible = keys.filter(({ midi }) => isVisible(midi)).map(({ midi }) => midi)
    const index = visible.indexOf(activeMidi)
    const targets: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      Home: 0,
      End: visible.length - 1,
    }
    if (!(key in targets)) return false
    focusKey(visible[Math.min(Math.max(targets[key], 0), visible.length - 1)])
    return true
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Ctrl K e os outros atalhos do site e do navegador passam direto.
    if (event.ctrlKey || event.metaKey || event.altKey) return

    const key = event.key.toLowerCase()
    const shortcut = shortcuts.indexOf(key)
    const isAction = key === 'enter' || key === ' '
    if (shortcut >= 0 || isAction) {
      event.preventDefault()
      if (!event.repeat) press(`key-${key}`, isAction ? activeMidi : firstMidi + shortcut)
      return
    }
    if (moveFocus(event.key)) event.preventDefault()
  }

  function handleKeyUp(event: KeyboardEvent<HTMLDivElement>) {
    // O Firefox dispara o clique ao soltar o Espaço; sem isto a nota tocaria duas vezes.
    if (event.key === ' ') event.preventDefault()
    release(`key-${event.key.toLowerCase()}`)
  }

  function releaseKeyboard() {
    for (const source of [...heldRef.current.keys()]) {
      if (source.startsWith('key-')) release(source)
    }
  }

  return (
    <div className="piano">
      <p id={hintId} className="piano__hint meta container">
        {hint}
      </p>
      <PianoPieces id={id} />
      <PianoBody id={id} />
      <div
        ref={keyboardRef}
        role="group"
        aria-label={label}
        aria-describedby={hintId}
        className="piano__keyboard"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
        // O foco já foi definido no pointerdown; o padrão do mousedown o tiraria do piano.
        onMouseDown={(event) => event.preventDefault()}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) releaseKeyboard()
        }}
      >
        {keys.map(({ midi, name, black, position, shortcut }) => (
          <button
            key={midi}
            type="button"
            className={`piano__key piano__key--${black ? 'black' : 'white'}`}
            style={black ? ({ '--position': position } as CSSProperties) : undefined}
            data-midi={midi}
            data-pressed={pressed.has(midi)}
            data-wide-only={midi > lastNarrowMidi || undefined}
            tabIndex={midi === activeMidi ? 0 : -1}
            aria-label={name}
            aria-keyshortcuts={shortcut}
          >
            {black ? <BlackKey id={id} /> : <WhiteKey id={id} index={position} />}
            {shortcut && (
              <kbd className="piano__shortcut" aria-hidden="true">
                {shortcut}
              </kbd>
            )}
          </button>
        ))}
      </div>
      <Drawing className="piano__case">
        <use href={`#${id}c`} x="-19" width="20" height="100%" />
        <use href={`#${id}c`} x="100%" width="20" height="100%" />
      </Drawing>
      <Drawing className="piano__slip">
        <rect className="piano__paper" width="100%" height="100%" />
        <use href={`#${id}t`} width="100%" height="8" />
        <use href={`#${id}r2`} x="-1%" y="15" width="38%" height="8" />
        <use href={`#${id}r0`} x="41%" y="16" width="60%" height="8" />
        <rect x="62%" y="3" width="38%" height="13" fill={`url(#${id}h)`} />
      </Drawing>
    </div>
  )
}
