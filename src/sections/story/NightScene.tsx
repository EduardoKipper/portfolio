import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
} from 'react'
import { createPortal, flushSync } from 'react-dom'
import { useContent } from '../../i18n/LocaleContext'
import { Edge, Graphite, NightLandscape, NightRevealed } from './nightDrawing'
import { Vanish } from './nightEscape'
import { hideouts } from './nightTerrain'
import type { SceneProps } from './SceneProps'
import { useEntrance } from './useEntrance'
import './NightScene.css'
import './nightEscape.css'

/** Luz da tocha: distância até o arqueiro, em pixels, e força de 0 (apagada) a 1. */
interface Light {
  x: number
  y: number
  glow: number
}

const allowsMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: no-preference)').matches

const centerOf = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2 }
}

/** Até onde a janela riscada chega (nightGraphite.ts), em raios da luz. */
const REACH = 0.98

/** Tocha que alcança o alvo com um pequeno atraso, como quem a carrega na mão. */
function useTorch(onChange: (light: Light, radius: number) => void) {
  const torchRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const lightRef = useRef<Light>({ x: 0, y: 0, glow: 0 })
  const targetRef = useRef<Light>({ x: 0, y: 0, glow: 0 })
  const frameRef = useRef(0)

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current)
      frameRef.current = 0
    },
    [],
  )

  function paint() {
    const [torch, world] = [torchRef.current, worldRef.current]
    if (!torch || !world) return
    const radius = torch.offsetWidth / 2
    const { x, y, glow } = lightRef.current
    torch.style.transform = `translate3d(${x}px, ${y}px, 0)`
    world.style.transform = `translate3d(${-x}px, ${-y}px, 0)`
    torch.style.opacity = String(glow)
    torch.style.visibility = glow > 0 ? 'visible' : 'hidden'
    onChange(lightRef.current, radius)
  }

  function follow(last: number) {
    frameRef.current = requestAnimationFrame((now) => {
      const [light, target] = [lightRef.current, targetRef.current]
      const elapsed = Math.min(Math.max(now - last, 0), 60)
      const step = 1 - Math.exp(-elapsed / 75)
      const [dx, dy, dg] = [target.x - light.x, target.y - light.y, target.glow - light.glow]
      const settled = Math.hypot(dx, dy) < 0.5 && Math.abs(dg) < 0.01
      lightRef.current = settled
        ? target
        : { x: light.x + dx * step, y: light.y + dy * step, glow: light.glow + dg * step }
      paint()
      frameRef.current = 0
      if (!settled) follow(now)
    })
  }

  /** O chão segura a luz: mais baixa, ela terminaria num corte reto na faixa do botão. */
  function aboveGround(y: number) {
    const torch = torchRef.current
    if (!torch?.parentElement) return y
    const radius = torch.offsetWidth / 2
    return Math.min(y, torch.parentElement.clientHeight - torch.offsetTop - radius * (1 + REACH))
  }

  function shine(target: Partial<Light>) {
    const next = { ...targetRef.current, ...target }
    targetRef.current = { ...next, y: aboveGround(next.y) }
    // Apagada, a tocha acende já no lugar, sem atravessar a cena.
    if (lightRef.current.glow === 0) lightRef.current = { ...targetRef.current, glow: 0 }
    if (!allowsMotion()) {
      lightRef.current = targetRef.current
      paint()
    } else if (!frameRef.current) {
      follow(performance.now())
    }
  }

  /** O arqueiro mudou de lugar: refaz as medidas para a luz continuar no mesmo ponto da tela. */
  function rebase(dx: number, dy: number) {
    const move = (light: Light) => ({ ...light, x: light.x + dx, y: light.y + dy })
    lightRef.current = move(lightRef.current)
    targetRef.current = move(targetRef.current)
    paint()
  }

  return { torchRef, worldRef, shine, rebase }
}

/** Olho do modo furtivo, em retas: `open` vai de 0 (fechado) a 1. */
function StealthEye({ open }: { open: number }) {
  // A pálpebra de cima sobe do mesmo lugar da de baixo.
  const lid = (low: number, high: number) => Math.round((low - (low - high) * open) * 10) / 10
  const upper = `L13,${lid(20, 6)}L24,${lid(22, 3)}L35,${lid(19.5, 6)}L45,14`
  return (
    <svg className="night__eye" viewBox="0 0 48 30" aria-hidden="true" focusable="false">
      <clipPath id="night-eye">
        <path d={`M3,14${upper}L35,20L24,22.5L13,20.5Z`} />
      </clipPath>
      <path
        d="M20,8.5L27,7.5L31,12.5L29,18.5L22,19.5L18,14.5Z"
        fill="currentColor"
        clipPath="url(#night-eye)"
      />
      <path
        d={`M3,14${upper}M2,13.4L13,20.5L24,22.5L35,20L46,13.2`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="bevel"
      />
      <path
        d="M10,20L6.6,24.5M17,22.5L15,27.5M24,23.4V28.6M31,22.5L33,27.5M38,20L41.4,24.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        opacity={Math.max(0, 1 - open * 2.5)}
      />
    </svg>
  )
}

interface TargetProps {
  label: string
  /** Quem recebe o foco quando o alvo some com ele. */
  heir: RefObject<HTMLElement | null>
  onShoot: (event: MouseEvent) => void
}

/** Alvo da flechada, por cima do arqueiro enquanto a luz o mostra. */
function Target({ label, heir, onShoot }: TargetProps) {
  const ref = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const [target, next] = [ref.current, heir.current]
    return () => {
      if (target === document.activeElement) next?.focus({ preventScroll: true })
    }
  }, [heir])

  return (
    <button
      ref={ref}
      type="button"
      className="night__target"
      aria-label={label}
      onClick={onShoot}
    />
  )
}

/** Distâncias até o arqueiro, em raios da luz: onde o olho começa a abrir e onde ele é visto. */
const NEAR = 2.2
const SEEN = 0.6
/** Quanto o dedo precisa andar de lado, em pixels, para carregar a tocha. */
const SWIPE = 12

/** Retrato do personagem dele: um arqueiro furtivo, então parece uma paisagem vazia. */
export function NightScene({ caption, children }: SceneProps) {
  const { stealth } = useContent().home.beyond
  const spotRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const entrance = useEntrance(spotRef, 0.9)
  const [open, setOpen] = useState(0)
  const [found, setFound] = useState(false)
  // Acesa pelo botão ou por um toque, a tocha fica onde está; só com o mouse ela segue o ponteiro.
  const [held, setHeld] = useState(false)
  // Segredo: flechadas que ele já levou e vezes em que mudou de lugar, contando a volta.
  const [{ hits, moves }, setEscape] = useState({ hits: 0, moves: 0 })
  // O alvo fica no mesmo lugar da tela, mas depois do botão da tocha na ordem de foco.
  const [sight, setSight] = useState<HTMLDivElement | null>(null)
  // Coluna em que o dedo encostou, até ele deslizar de lado: quem só rola a página não a acende.
  const touchX = useRef<number | null>(null)
  const pointer = useRef('')
  const justLit = useRef(false)

  const gone = hits === hideouts.length
  const detected = found && !gone
  const hideout = hideouts[hits] ?? hideouts[0]

  const { torchRef, worldRef, shine, rebase } = useTorch(({ x, y, glow }, radius) => {
    const distance = Math.hypot(x, y) / (radius || 1)
    const exposure = glow * Math.min(Math.max((NEAR - distance) / (NEAR - SEEN), 0), 1)
    setOpen(Math.round(exposure * 16) / 16)
    setFound((was) => exposure > (was ? 0.85 : 0.98))
  })

  function shineAt(event: MouseEvent) {
    if (!spotRef.current) return
    const archer = centerOf(spotRef.current)
    shine({ x: event.clientX - archer.x, y: event.clientY - archer.y, glow: 1 })
  }

  function handleDown(event: PointerEvent) {
    touchX.current = event.clientX
    pointer.current = event.pointerType
    justLit.current = false
  }

  function handleMove(event: PointerEvent) {
    if (event.pointerType !== 'touch') {
      if (!held) shineAt(event)
      return
    }
    if (touchX.current !== null && Math.abs(event.clientX - touchX.current) < SWIPE) return
    touchX.current = null
    setHeld(true)
    shineAt(event)
  }

  function handleUp(event: PointerEvent) {
    if (event.pointerType !== 'touch') return
    justLit.current = !detected
    setHeld(true)
    shineAt(event)
  }

  function handleLeave(event: PointerEvent) {
    if (event.pointerType !== 'touch' && !held) shine({ glow: 0 })
  }

  /** Muda o arqueiro de lugar sem tirar a luz do lugar. */
  function relocate(nextHits: number) {
    const spot = spotRef.current
    if (!spot) return
    const before = centerOf(spot)
    flushSync(() => setEscape({ hits: nextHits, moves: moves + 1 }))
    const after = centerOf(spot)
    rebase(before.x - after.x, before.y - after.y)
  }

  function shoot(event: MouseEvent) {
    // O toque que o iluminou não vale como flechada, mesmo que o alvo surja debaixo do dedo.
    if (justLit.current) {
      justLit.current = false
      return
    }
    const byKeyboard = event.detail === 0
    if (byKeyboard) buttonRef.current?.focus()
    relocate(hits + 1)
    setHeld(false)
    // Quem segura a tocha é o mouse; sem ele, ela se apaga junto com o clarão.
    if (!byKeyboard && pointer.current === 'mouse') shineAt(event)
    else shine({ glow: 0 })
  }

  function toggle() {
    if (gone) relocate(0)
    shine(held || gone ? { glow: 0 } : { x: 0, y: 0, glow: 1 })
    setHeld(!held && !gone)
  }

  const speech = gone ? stealth.fled : stealth.dodges[hits - 1]
  const line = speech ?? caption
  const status = gone ? stealth.gone : detected ? stealth.detected : stealth.hidden
  const torchLabel = gone ? stealth.callBack : held ? stealth.unlight : stealth.light

  return (
    <div
      className="scene-dark night"
      data-entrance={entrance}
      data-detected={detected || undefined}
      data-hits={hits || undefined}
      style={
        {
          '--night-hide-x': hideout.x,
          '--night-hide-y': hideout.y,
          '--night-hide-scale': hideout.scale,
        } as CSSProperties
      }
    >
      <Graphite />
      <div
        className="night__stage"
        data-cursor="lit"
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleUp}
        onPointerLeave={handleLeave}
      >
        <div className="night__scene" aria-hidden="true">
          <NightLandscape hits={hits} moves={moves} />
          <div ref={torchRef} className="night__torch">
            <div ref={worldRef} className="night__world">
              <NightRevealed hits={hits} />
            </div>
          </div>
          <div className="night__fx night__camera">
            {hits > 0 && <Vanish key={hits} {...hideouts[hits - 1]} />}
          </div>
          <div ref={spotRef} className="night__spot" />
        </div>
        <div className="container night__text">{children}</div>
        {detected &&
          sight &&
          createPortal(<Target label={stealth.shoot} heir={buttonRef} onShoot={shoot} />, sight)}
      </div>

      <div className="night__bar">
        <div className="container night__bar-content">
          <StealthEye open={gone ? 0 : open} />
          <p className="night__status" aria-live="polite">
            {status}
          </p>
          {line && (
            <p
              className="meta night__caption"
              data-speech={speech ? '' : undefined}
              data-caption={caption}
              data-fled={stealth.fled}
              aria-live="polite"
            >
              <span key={hits}>{line}</span>
            </p>
          )}
          <button
            ref={buttonRef}
            type="button"
            className="button button--secondary night__button"
            onClick={toggle}
          >
            {torchLabel}
          </button>
        </div>
      </div>
      <Edge />
      <div ref={setSight} className="night__sight" />
    </div>
  )
}
