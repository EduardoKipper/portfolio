/*
 * Rolagem em cenas, a mesma para a página inicial e para a Sobre: um giro da roda, um gesto ou uma
 * tecla leva a rolagem até a próxima parada. Quem usa diz onde ficam as paradas.
 */

/** Sem isto, as páginas ficam paradas (a mesma condição está em journey.css e em sheets.css). */
export const STAGED = '(prefers-reduced-motion: no-preference) and (min-height: 34rem)'

interface Scenes {
  /** Próxima parada nessa direção; nula quando a rolagem é livre. */
  stopFrom: (way: number) => number | null
  /** Quanto dura a cena daqui até a parada, em ms. */
  timeTo: (target: number) => number
  /** Para onde ir quando uma rolagem solta (barra, embalo do dedo) termina; nulo para ficar. */
  settle: (direction: number) => number | null
  /** Redesenha a partir da posição da rolagem, a cada quadro. */
  draw: () => void
  /** Ritmo da cena, de 0 a 1. */
  ease?: (part: number) => number
}

/** Um quadro que demorou mais que isto não faz a cena saltar: ela só termina um pouco depois. */
const LONGEST_FRAME = 100
/** Quanto o dedo anda até valer como gesto, em pixels. */
const SWIPE = 18
/** Sem scrollend (Safari antigo), a rolagem parou quando passa este tempo sem se mexer. */
const STILL = 140

const wave = (value: number) => (1 - Math.cos(Math.PI * value)) / 2

const busy = (target: EventTarget | null) =>
  Boolean(document.querySelector('dialog[open]')) ||
  (target instanceof Element && Boolean(target.closest('dialog, .site-header')))

export function listenToScenes({ stopFrom, timeTo, settle, draw, ease = wave }: Scenes) {
  let frame = 0
  let moving = false
  let rate = 1
  let startedAt = 0
  let direction = 1
  let lastY = window.scrollY
  let lastWheel = { at: 0, size: 0 }
  /** Gesto feito durante uma cena: toca a seguinte assim que ela termina. */
  let queued = 0
  const hasScrollEnd = 'onscrollend' in window
  let still = 0
  let touch: { x: number; y: number; done: boolean } | null = null

  const go = (target: number, duration: number) => {
    cancelAnimationFrame(frame)
    const from = window.scrollY
    let [elapsed, before] = [0, performance.now()]
    moving = true
    queued = 0
    rate = 1
    startedAt = before
    direction = Math.sign(target - from) || direction
    const tick = (now: number) => {
      elapsed += Math.min(now - before, LONGEST_FRAME) * rate
      before = now
      const part = Math.min(Math.max(elapsed / duration, 0), 1)
      window.scrollTo({ top: from + (target - from) * ease(part), behavior: 'instant' })
      draw()
      if (part < 1) {
        frame = requestAnimationFrame(tick)
        return
      }
      lastY = window.scrollY
      moving = false
      const next = queued ? stopFrom(queued) : null
      if (next !== null) play(next)
    }
    frame = requestAnimationFrame(tick)
  }

  const play = (target: number) => go(target, timeTo(target))

  /** Mudar de ideia no meio da cena volta na hora, em vez de esperar ela acabar. */
  const turnBack = (way: number) => {
    const target = way === -direction ? stopFrom(way) : null
    if (target !== null) play(target)
    return target !== null
  }

  const onWheel = (event: WheelEvent) => {
    const { deltaX, deltaY, timeStamp } = event
    if (event.ctrlKey || Math.abs(deltaX) >= Math.abs(deltaY) || busy(event.target)) return
    const size = Math.abs(deltaY) * (event.deltaMode === 1 ? 40 : 1)
    // Roda com dentes: sempre múltiplo de 120. O touchpad manda uma fila de valores que diminuem.
    const { wheelDeltaY } = event as WheelEvent & { wheelDeltaY?: number }
    const notch = wheelDeltaY ? Math.abs(wheelDeltaY) % 120 === 0 : event.deltaMode === 1
    const push = notch || timeStamp - lastWheel.at > 160 || size > lastWheel.size * 1.5 + 4
    lastWheel = { at: timeStamp, size }
    if (moving) {
      event.preventDefault()
      if (push && turnBack(Math.sign(deltaY))) return
      // Quem insiste depois de meio segundo quer chegar logo.
      if (push && performance.now() - startedAt > 550) rate = 2.6
      return
    }
    const target = stopFrom(Math.sign(deltaY))
    if (target === null) return
    event.preventDefault()
    if (push) play(target)
  }

  const onKey = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
    const from = event.target instanceof Element ? event.target : null
    if (busy(from) || from?.closest('input, textarea, select, [contenteditable]')) return
    const space = event.key === ' ' && !from?.closest('button, a, [role="button"]')
    let way = 0
    if (event.key === 'ArrowDown' || event.key === 'PageDown') way = 1
    else if (event.key === 'ArrowUp' || event.key === 'PageUp') way = -1
    else if (space) way = event.shiftKey ? -1 : 1
    if (!way) return
    const target = moving ? null : stopFrom(way)
    if (moving || target !== null) event.preventDefault()
    if (target !== null) play(target)
  }

  const onTouchStart = (event: TouchEvent) => {
    const [finger] = event.touches
    touch =
      event.touches.length === 1 && !busy(event.target)
        ? { x: finger.clientX, y: finger.clientY, done: false }
        : null
  }

  const onTouchMove = (event: TouchEvent) => {
    if (!touch || event.touches.length > 1) return
    const [finger] = event.touches
    const [x, y] = [touch.x - finger.clientX, touch.y - finger.clientY]
    const way = Math.sign(y)
    if (moving || touch.done) {
      if (event.cancelable) event.preventDefault()
      if (touch.done || Math.abs(y) < SWIPE) return
      touch.done = true
      if (turnBack(way)) return
      queued = way
      rate = 2
      return
    }
    // O polegar anda em curva: só um gesto bem deitado é de quem está na cena, e não da página.
    if (Math.abs(x) > Math.abs(y) * 2 && Math.abs(x) > SWIPE) return
    const target = stopFrom(way || 1)
    if (target === null || !event.cancelable) return
    event.preventDefault()
    if (Math.abs(y) < SWIPE) return
    touch.done = true
    play(target)
  }

  const onTouchEnd = () => {
    touch = null
  }

  const onScroll = () => {
    if (moving) return
    const y = window.scrollY
    if (y !== lastY) direction = Math.sign(y - lastY)
    lastY = y
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(draw)
    if (hasScrollEnd) return
    window.clearTimeout(still)
    still = window.setTimeout(onScrollEnd, STILL)
  }

  const onScrollEnd = () => {
    if (moving || touch) return
    const target = settle(direction)
    if (target !== null) play(target)
  }

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('scrollend', onScrollEnd)
  window.addEventListener('wheel', onWheel, { passive: false })
  window.addEventListener('keydown', onKey)
  window.addEventListener('touchstart', onTouchStart, { passive: true })
  window.addEventListener('touchmove', onTouchMove, { passive: false })
  window.addEventListener('touchend', onTouchEnd)
  window.addEventListener('touchcancel', onTouchEnd)

  return {
    go,
    stop: () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(still)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('scrollend', onScrollEnd)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
    },
  }
}
