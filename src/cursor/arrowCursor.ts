import arrowArt from './arrow.svg?raw'
import litArt from './arrow-lit.svg?raw'
import { LENGTH, REST, settle, trail, turn, twang, TWANG_TIME } from './arrowMotion'
import bowArt from './bow.svg?raw'
import './arrowCursor.css'

/** Onde o clique faz alguma coisa, a flecha acende. */
const ACTION = 'a[href], button:enabled, summary, select, [role="option"], [data-cursor="lit"]'

/** Onde a barra de texto do sistema ajuda mais do que a flecha. */
const TEXT_FIELD = 'input, textarea, [contenteditable]'

/** Quem pede menos movimento ou mais contraste fica com o cursor parado (tokens.css). */
const CALM = '(prefers-reduced-motion: reduce), (prefers-contrast: more), (forced-colors: active)'

const SPARKS = 18
/** Em voo, uma faísca a cada tantos px percorridos. */
const SPARK_EVERY = 38
const SPARK_SPEED = 600

/** A barra de rolagem mostra a seta do sistema; duas setas juntas confundiriam. */
function overScrollbar({ target, clientX, clientY }: PointerEvent): boolean {
  const page = document.documentElement
  if (clientX >= page.clientWidth || clientY >= page.clientHeight) return true
  if (!(target instanceof HTMLElement) || !target.clientWidth) return false
  const bar = target.offsetWidth - target.clientWidth - 2 * target.clientLeft
  return bar > 4 && clientX >= target.getBoundingClientRect().right - target.clientLeft - bar
}

/** Cria a flecha e devolve a função que a desfaz. */
function createArrow(): () => void {
  const page = document.documentElement
  const events = new AbortController()

  // Um popover fica na camada mais alta da página, inclusive por cima da busca rápida (<dialog>).
  const layer = document.createElement('div')
  layer.className = 'arrow-cursor'
  layer.setAttribute('popover', 'manual')
  layer.setAttribute('aria-hidden', 'true')
  layer.innerHTML = `
    <div class="arrow-cursor__ring"></div>
    ${'<i class="arrow-cursor__spark"></i>'.repeat(SPARKS)}
    <div class="arrow-cursor__flight">
      <div class="arrow-cursor__bow">${bowArt}</div>
      <div class="arrow-cursor__arrow">${arrowArt}${litArt}</div>
    </div>`
  const flight = layer.querySelector<HTMLElement>('.arrow-cursor__flight')!
  const ring = layer.querySelector<HTMLElement>('.arrow-cursor__ring')!
  const sparks = layer.querySelectorAll<HTMLElement>('.arrow-cursor__spark')

  let x = 0
  let y = 0
  let angle = REST
  let speed = 0
  let pull = 0
  let pressed = false
  let visible = false
  let overText = false
  let topDialog: Element | null = null
  let nextSpark = 0
  let untilSpark = SPARK_EVERY
  let movedAt = 0
  let releasedAt = -Infinity
  let frameAt = 0
  let frame = 0

  function draw(now: number) {
    const seconds = Math.min(Math.max(now - frameAt, 0) / 1000, 0.05)
    frameAt = now
    if (now - movedAt > 24) speed *= Math.exp(-seconds / 0.06)
    angle = settle(angle, speed, seconds)

    const goal = pressed ? 1 : 0
    pull += (goal - pull) * (1 - Math.exp(-seconds * (pressed ? 24 : 60)))

    const sinceRelease = (now - releasedAt) / 1000
    flight.style.transform = `translate(${x}px, ${y}px) rotate(${angle - REST + twang(sinceRelease)}rad)`
    flight.style.setProperty('--pull', pull.toFixed(3))

    // Parada de vez, a flecha não gasta mais nada até o próximo movimento.
    const still =
      speed < 4 &&
      Math.abs(turn(REST, angle)) < 0.002 &&
      Math.abs(goal - pull) < 0.004 &&
      sinceRelease > TWANG_TIME
    frame = still ? 0 : requestAnimationFrame(draw)
  }

  function wake() {
    if (frame) return
    frameAt = performance.now()
    frame = requestAnimationFrame(draw)
  }

  function show(shown: boolean) {
    if (shown === visible) return
    visible = shown
    layer.toggleAttribute('data-away', !shown)
    if (!shown) return
    // Entrou na página agora: aparece no lugar, sem voar da última posição.
    speed = 0
    angle = REST
    page.dataset.cursor = 'arrow'
  }

  /** Uma faísca que sai de um ponto, anda na direção dada e se apaga. */
  function spark(fromX: number, fromY: number, direction: number, reach: number, fall = 0) {
    const toX = fromX + Math.cos(direction) * reach
    const toY = fromY + Math.sin(direction) * reach + fall
    sparks[nextSpark].animate(
      [
        { opacity: 1, transform: `translate(${fromX}px, ${fromY}px) rotate(45deg)` },
        { opacity: 0, transform: `translate(${toX}px, ${toY}px) rotate(45deg) scale(0.3)` },
      ],
      { duration: 380 + Math.random() * 260, easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
    )
    nextSpark = (nextSpark + 1) % SPARKS
  }

  function onMove(event: PointerEvent) {
    if (event.pointerType !== 'mouse') return
    // O botão pode ter sido solto fora da janela, sem aviso: o arco não fica armado para sempre.
    if (!event.buttons) pressed = false
    show(!overText && !overScrollbar(event))
    const dx = event.clientX - x
    const dy = event.clientY - y
    x = event.clientX
    y = event.clientY

    if (visible && movedAt) {
      const distance = Math.hypot(dx, dy)
      const seconds = Math.max(event.timeStamp - movedAt, 4) / 1000
      speed += (Math.min(distance / seconds, 6000) - speed) * 0.4
      angle = trail(angle, dx, dy)
      if (speed > SPARK_SPEED) untilSpark -= distance
      if (untilSpark < 0) {
        untilSpark = SPARK_EVERY * (0.7 + Math.random() * 0.6)
        const tailX = x + Math.cos(angle) * LENGTH
        const tailY = y + Math.sin(angle) * LENGTH
        spark(tailX, tailY, angle + (Math.random() - 0.5) * 1.2, 10 + Math.random() * 12, 12)
      }
    }
    movedAt = event.timeStamp
    wake()
  }

  function onOver({ pointerType, target }: PointerEvent) {
    if (pointerType !== 'mouse' || !(target instanceof Element)) return
    layer.toggleAttribute('data-lit', target.closest(ACTION) !== null)
    overText = target.matches(TEXT_FIELD)

    // A busca rápida abriu por cima: a flecha volta para o alto da pilha.
    const dialog = target.closest('dialog')
    if (dialog && dialog !== topDialog) {
      layer.hidePopover()
      layer.showPopover()
    }
    topDialog = dialog
  }

  function onDown({ pointerType, button }: PointerEvent) {
    // Num aparelho com toque e mouse, o dedo aposenta a flecha até o mouse voltar a andar.
    if (pointerType !== 'mouse') return show(false)
    if (button !== 0) return
    pressed = true
    wake()
  }

  function onUp({ pointerType, button }: PointerEvent) {
    if (pointerType !== 'mouse' || button !== 0 || !pressed) return
    pressed = false
    releasedAt = performance.now()
    wake()
    if (!visible) return
    ring.animate(
      [
        { opacity: 1, transform: `translate(${x}px, ${y}px) scale(0.12)` },
        { opacity: 0, transform: `translate(${x}px, ${y}px) scale(1)` },
      ],
      { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    )
    // Os estilhaços voltam na direção de onde a flecha veio.
    for (let index = 0; index < 6; index += 1)
      spark(x, y, angle + (index - 2.5) * 0.5, 14 + Math.random() * 14)
  }

  function onCancel() {
    pressed = false
    wake()
  }

  const options = { passive: true, signal: events.signal }
  document.addEventListener('pointermove', onMove, options)
  document.addEventListener('pointerover', onOver, options)
  document.addEventListener('pointerdown', onDown, options)
  document.addEventListener('pointerup', onUp, options)
  document.addEventListener('pointercancel', onCancel, options)
  document.addEventListener('dragstart', () => show(false), options)
  page.addEventListener('pointerleave', () => show(false), options)

  layer.toggleAttribute('data-away', true)
  document.body.append(layer)
  layer.showPopover()

  return () => {
    events.abort()
    cancelAnimationFrame(frame)
    layer.remove()
  }
}

/** Quem preferiu o cursor do sistema continua com ele nas próximas visitas. */
const CHOICE = 'cursor'
let prefersSystem = false
let refresh = () => {}

/**
 * Troca o cursor por uma flecha de arqueiro que voa com o mouse, acende sobre o que é clicável e
 * arma o arco enquanto o botão está apertado. É só enfeite: sem ela, o CSS mostra a flecha parada.
 */
export function startArrowCursor(): void {
  const page = document.documentElement
  const calm = window.matchMedia(CALM)
  let remove: (() => void) | undefined
  try {
    prefersSystem = localStorage.getItem(CHOICE) === 'system'
  } catch {
    // Navegador sem armazenamento: vale o padrão.
  }

  refresh = () => {
    remove?.()
    remove = undefined
    delete page.dataset.cursor
    if (prefersSystem) page.dataset.cursor = 'system'
    else if (!calm.matches && typeof page.showPopover === 'function') remove = createArrow()
  }
  refresh()
  calm.addEventListener('change', refresh)
}

/** Alterna entre a flecha e o cursor do sistema (comando da busca rápida). */
export function toggleArrowCursor(): void {
  prefersSystem = !prefersSystem
  try {
    if (prefersSystem) localStorage.setItem(CHOICE, 'system')
    else localStorage.removeItem(CHOICE)
  } catch {
    // Sem armazenamento, a escolha vale só nesta visita.
  }
  refresh()
}
