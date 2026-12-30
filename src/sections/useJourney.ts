import { useCallback, useEffect, useRef, useState } from 'react'
import {
  BELT,
  BELT_END,
  FRAME,
  GAP,
  ITEM_START,
  ITEM_STEP,
  LAST_BOX,
  SHEET_ITEM,
  SHEET_WIDTH,
  WALL_PACE,
} from './lineView'

/*
 * A página inicial em cenas: um giro da roda, um gesto ou uma tecla toca a cena inteira até a
 * próxima parada. A rolagem continua sendo a única verdade, e o desenho sai dela: a barra, o foco do
 * teclado e o botão de voltar funcionam como em qualquer página. Sem JavaScript, com movimento
 * reduzido ou em janela baixa, vale a versão parada (a mesma condição está em journey.css).
 */
const STAGED = '(prefers-reduced-motion: no-preference) and (min-height: 34rem)'

/* Tempo da linha (--s), em estações: começa na capa, a folha cai na esteira e a cena para. */
const START = -0.6
const LANDING = -0.04
const REST = 0.55
/** Rolagem extra, em passos, para a última caixa chegar ao fim da esteira. */
const TAIL = 0.5
/** Quanto a câmera avança para mostrar o fim da esteira. */
const LOOK_AHEAD = 0.3

/** Quanto a câmera se afasta no meio do caminho entre duas estações. */
const PULL_BACK = 0.16

/** Duração das cenas, em ms: a folha que cai, de uma estação à outra, a caixa e o fim da página. */
const TIMES = { sheet: 2600, station: 2000, box: 2300, end: 900, focus: 700 } as const

/** Distância do olho à folha, em pixels: quanto menor, mais ela se deita. */
const EYE = 1300
const TILT = 1.12
const SPIN = -0.34

type Point = { x: number; y: number }

const clamp = (value: number, min = 0, max = 1) => Math.min(Math.max(value, min), max)
const mix = (from: number, to: number, part: number) => from + (to - from) * part
const smooth = (value: number) => value * value * (3 - 2 * value)
const ease = (value: number) => (1 - Math.cos(Math.PI * value)) / 2

interface Parts {
  journey: HTMLElement
  hero: HTMLElement
  line: HTMLElement
  stage: HTMLElement
  drawing: SVGSVGElement
  camera: SVGGElement
  world: SVGGElement
  wall: SVGGElement
  content: HTMLElement
  paper: SVGElement
  sheet: SVGSVGElement
  box: SVGSVGElement
  teaser: HTMLElement
  bush: SVGSVGElement
}

function findParts(journey: HTMLElement): Parts | null {
  const find = <T extends Element>(selector: string) => journey.querySelector<T>(selector)
  const parts = {
    journey,
    hero: find<HTMLElement>('.hero'),
    line: find<HTMLElement>('.line'),
    stage: find<HTMLElement>('.line__stage'),
    drawing: find<SVGSVGElement>('.line__svg'),
    camera: find<SVGGElement>('.line__camera'),
    world: find<SVGGElement>('.line__world'),
    wall: find<SVGGElement>('.line__wall'),
    content: find<HTMLElement>('.line__content'),
    paper: find<SVGElement>('.line__landing'),
    sheet: find<SVGSVGElement>('.journey__sheet'),
    box: find<SVGSVGElement>('.journey__box'),
    teaser: find<HTMLElement>('.teaser'),
    bush: find<SVGSVGElement>('.teaser__bush'),
  }
  return Object.values(parts).every(Boolean) ? (parts as Parts) : null
}

/**
 * O que anda com --s, cada parte com o trecho em que ela aparece. A variável vai direto em quem está
 * em cena: posta na seção, cada quadro recalcularia o estilo do desenho inteiro.
 */
function movingParts(line: HTMLElement, count: number) {
  const number = (element: SVGElement, name: string) => Number(element.style.getPropertyValue(name))
  const stations = [...line.querySelectorAll<SVGElement>('.line__station')].map((element) => {
    const index = number(element, '--i')
    return { element, index, from: index - 1.3, to: index + 1.5, last: '' }
  })
  const runs = [...line.querySelectorAll<SVGElement>('.line__run')].map((element) => ({
    element,
    index: null,
    from: Math.max(-2, number(element, '--start') / GAP - 1.3),
    to: Math.min(count + 2, number(element, '--end') / GAP + 1.5),
    last: '',
  }))
  return [...stations, ...runs]
}

/** Medidas da página, refeitas quando a janela muda. Os pontos do palco são relativos a ele. */
function measure({ journey, hero, line, stage, drawing, teaser, bush }: Parts, count: number) {
  const header = parseFloat(getComputedStyle(stage).top) || 0
  const height = stage.offsetHeight
  const top = (element: Element) => window.scrollY + element.getBoundingClientRect().top

  // Capa mais alta que a tela (celular): ela rola até o fim e só então vira folha.
  const heroTop = Math.min(0, height - hero.offsetHeight)
  hero.style.setProperty('--hero-top', `${header + heroTop}px`)

  const start = Math.max(0, top(line) - header)
  const travel = line.offsetHeight - height
  const step = travel / (count + TAIL)
  const release = start + travel
  const teaserStop = top(teaser) - header
  const end = document.documentElement.scrollHeight - window.innerHeight

  const [stageBox, drawingBox] = [stage.getBoundingClientRect(), drawing.getBoundingClientRect()]
  const scale = Math.min(drawingBox.width / FRAME.w, drawingBox.height / FRAME.h)
  // Folha em pé, no celular: mais estreita, para não cair maior que a máquina.
  const paperWidth = SHEET_WIDTH * Math.min(1, Math.sqrt(hero.offsetWidth / hero.offsetHeight))
  /** Origem do desenho (chão, no meio) em pixels do palco. */
  const origin: Point = {
    x: drawingBox.left - stageBox.left + drawingBox.width / 2,
    y: drawingBox.bottom - stageBox.top - (FRAME.top + FRAME.h) * scale,
  }

  const [journeyBox, bushBox] = [journey.getBoundingClientRect(), bush.getBoundingClientRect()]
  const stops = [
    start,
    ...Array.from({ length: count }, (_, i) => start + (i + 1) * step),
    teaserStop,
  ]
  // Rodapé que cabe numa tela também é uma parada; maior que isso, a rolagem volta a ser livre.
  if (end - teaserStop > 8 && end - teaserStop <= window.innerHeight) stops.push(end)

  return {
    header,
    height,
    width: hero.offsetWidth,
    start,
    step,
    release,
    teaserStop,
    stops,
    scale,
    /** Até que distância da câmera, em estações, uma estação aparece (com ela no mais longe). */
    reach: hero.offsetWidth / 2 / scale / GAP / (1 - PULL_BACK) + 0.4,
    origin,
    full: hero.offsetWidth / (paperWidth * scale),
    paperWidth,
    heroSize: { x: hero.offsetWidth, y: hero.offsetHeight },
    from: { x: hero.offsetWidth / 2, y: heroTop + hero.offsetHeight / 2 },
    /** De onde a caixa cai e onde ela some, em pixels da jornada inteira. */
    boxFrom: {
      x: origin.x + (BELT_END - LOOK_AHEAD * GAP) * scale,
      y: line.offsetTop + travel + origin.y + (BELT - 1) * scale,
    },
    boxTo: {
      x: bushBox.left - journeyBox.left + bushBox.width * 0.47,
      y: bushBox.top - journeyBox.top + bushBox.height * 0.66,
    },
  }
}

/** Contorno a lápis da folha que cai: quatro linhas que passam um pouco do canto. */
function outline(corners: Point[]) {
  const edge = (from: Point, to: Point, over: number) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
    const [x, y] = [((to.x - from.x) / length) * over, ((to.y - from.y) / length) * over]
    const at = (px: number, py: number) => `${px.toFixed(1)} ${py.toFixed(1)}`
    return `M${at(from.x - x, from.y - y)}L${at(to.x + x * 0.6, to.y + y * 0.6)}`
  }
  return corners.map((from, i) => edge(from, corners[(i + 1) % 4], i % 2 ? 3 : 7)).join('')
}

/**
 * Liga a rolagem às cenas da página inicial. Devolve a estação ativa: nula na versão parada e -1
 * enquanto a folha da capa ainda não caiu.
 */
export function useJourney(count: number) {
  const ref = useRef<HTMLDivElement>(null)
  const reach = useRef<(index: number) => void>(() => {})
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const journey = ref.current
    if (!journey || typeof window.matchMedia !== 'function') return
    if (typeof ResizeObserver !== 'function') return
    const staged = window.matchMedia(STAGED)
    const parts = findParts(journey)
    if (!parts) return
    const { hero, line, camera, world, wall, content, paper, sheet, box } = parts
    const [sheetPath, sheetSecond] = sheet.querySelectorAll('path')
    const actors = movingParts(line, count)
    let lastLanding = -1

    let page: ReturnType<typeof measure> | null = null
    let frame = 0
    let moving = false
    let rate = 1
    let startedAt = 0
    let direction = 1
    let lastY = window.scrollY
    let lastWheel = { at: 0, size: 0 }
    let touch: { x: number; y: number; done: boolean } | null = null

    /** A folha: a capa inteira encolhe e se deita sobre o papel que anda na esteira. */
    const drawSheet = (part: number, s: number) => {
      if (!page) return
      const { origin, scale, from, full, heroSize, paperWidth } = page
      const held = part > 0 && part < 1
      hero.style.willChange = held ? 'transform, opacity' : ''
      hero.style.pointerEvents = part > 0.02 ? 'none' : ''
      sheet.style.display = held ? 'block' : 'none'
      if (!held) {
        hero.style.transform = ''
        hero.style.opacity = part >= 1 ? '0' : ''
        return
      }

      const paper = ITEM_START - SHEET_ITEM * ITEM_STEP + s * GAP
      const landed = ITEM_START - SHEET_ITEM * ITEM_STEP + LANDING * GAP
      const near = smooth(part)
      const size = Math.exp(Math.log(full) * (1 - near))
      const center: Point = {
        x: mix(from.x, origin.x + landed * scale, smooth(near)),
        y: mix(from.y, origin.y + (BELT - 18) * scale, near) - Math.sin(Math.PI * near) * 46,
      }
      // A câmera se afasta junto: a folha está sempre pousada no mesmo papel da esteira.
      const x = (center.x - origin.x) / scale - size * paper
      const y = (center.y - origin.y) / scale - size * (BELT - 18)
      camera.setAttribute(
        'transform',
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${size.toFixed(4)})`,
      )

      const shrink = (size * scale * paperWidth) / heroSize.x
      const [tilt, spin] = [TILT * smooth(clamp(part * 1.15)), SPIN * near * near]
      const fade = clamp((1 - part) / 0.08)
      hero.style.transform =
        `translate(${(center.x - from.x).toFixed(2)}px, ${(center.y - from.y).toFixed(2)}px) ` +
        `perspective(${EYE}px) rotateX(${tilt.toFixed(4)}rad) rotateZ(${spin.toFixed(4)}rad) ` +
        `scale(${shrink.toFixed(5)})`
      hero.style.opacity = String(fade)

      const [w, h] = [(heroSize.x / 2) * shrink, (heroSize.y / 2) * shrink]
      const corners = [
        [-w, -h],
        [w, -h],
        [w, h],
        [-w, h],
      ].map(([px, py]) => {
        const turnedY = px * Math.sin(spin) + py * Math.cos(spin)
        const near = EYE / (EYE - turnedY * Math.sin(tilt))
        return {
          x: center.x + (px * Math.cos(spin) - py * Math.sin(spin)) * near,
          y: center.y + turnedY * Math.cos(tilt) * near,
        }
      })
      const path = outline(corners)
      sheetPath.setAttribute('d', path)
      sheetSecond.setAttribute('d', path)
      sheet.style.opacity = String(Math.min(fade, clamp(part * 14)))
    }

    const draw = () => {
      if (!page) return
      const y = window.scrollY
      const { start, step, release, teaserStop, scale, boxFrom, boxTo } = page
      const steps = (y - start) / step
      const tail = clamp((steps - count) / TAIL)
      const fall = clamp((y - release) / (teaserStop - release))

      let s = mix(START, REST, clamp(steps))
      if (steps > 1) s = Math.min(steps, count) - 1 + REST
      if (tail > 0) s = count - 1 + mix(REST, LAST_BOX, tail) + Math.min(fall * 0.63, 0.15)

      let position = 0
      let trip = 0
      for (let index = 1; index < count; index += 1) {
        const part = clamp((s - index + 0.45) / 0.52)
        position += smooth(part)
        if (part < 1) trip = Math.max(trip, part)
      }
      position += LOOK_AHEAD * smooth(tail)

      const landing = clamp((s - START) / (LANDING - START))
      for (const actor of actors) {
        // Estação fora da tela não é nem pintada.
        if (actor.index !== null) {
          const shown = Math.abs(actor.index - position) < page.reach ? '' : 'none'
          if (actor.element.style.display !== shown) actor.element.style.display = shown
          if (shown) continue
        }
        const time = clamp(s, actor.from, actor.to).toFixed(4)
        if (time === actor.last) continue
        actor.last = time
        actor.element.style.setProperty('--s', time)
      }
      world.style.transform = `translateX(${(-position * GAP).toFixed(2)}px)`
      wall.style.transform = `translateX(${(position * GAP * (1 - WALL_PACE)).toFixed(2)}px)`
      if (landing !== lastLanding) {
        lastLanding = landing
        content.style.setProperty('--sheet', landing.toFixed(3))
        paper.style.opacity = clamp((landing - 0.92) * 12.5).toFixed(3)
      }
      // No caminho a câmera se afasta um pouco e volta a chegar perto na estação.
      const zoom = 1 - PULL_BACK * Math.sin(Math.PI * trip)
      camera.setAttribute('transform', `scale(${zoom.toFixed(4)})`)
      drawSheet(landing, s)

      box.style.opacity = tail >= 1 && fall < 1 ? '1' : '0'
      if (tail >= 1) {
        const x = mix(boxFrom.x, boxTo.x, 1 - (1 - fall) ** 1.7)
        const top = mix(boxFrom.y, boxTo.y, fall ** 1.55)
        box.style.transform =
          `translate(${x.toFixed(1)}px, ${top.toFixed(1)}px) ` +
          `rotate(${(fall * 205).toFixed(1)}deg) scale(${scale.toFixed(3)})`
      }
      if (fall > 0.985) journey.dataset.landed = ''
      else if (fall < 0.5) delete journey.dataset.landed

      setActive(clamp(Math.floor(s + 0.12), -1, count - 1))
    }

    const refresh = () => {
      if (staged.matches) {
        page = measure(parts, count)
        draw()
        return
      }
      page = null
      for (const actor of actors) {
        actor.last = ''
        actor.element.style.removeProperty('--s')
        actor.element.style.removeProperty('display')
      }
      lastLanding = -1
      content.style.removeProperty('--sheet')
      for (const element of [world, wall]) element.style.removeProperty('transform')
      paper.style.removeProperty('opacity')
      hero.removeAttribute('style')
      camera.removeAttribute('transform')
      sheet.style.display = 'none'
      setActive(null)
    }

    const go = (target: number, duration: number) => {
      cancelAnimationFrame(frame)
      const from = window.scrollY
      let [elapsed, before] = [0, performance.now()]
      moving = true
      rate = 1
      startedAt = before
      direction = Math.sign(target - from) || direction
      const tick = (now: number) => {
        elapsed += (now - before) * rate
        before = now
        const part = clamp(elapsed / duration)
        window.scrollTo({ top: mix(from, target, ease(part)), behavior: 'instant' })
        draw()
        if (part < 1) {
          frame = requestAnimationFrame(tick)
          return
        }
        lastY = window.scrollY
        moving = false
      }
      frame = requestAnimationFrame(tick)
    }

    /** Próxima parada nessa direção; nula quando a rolagem é livre (capa alta e fim da página). */
    const stopFrom = (way: number) => {
      if (!page) return null
      const { stops, start, teaserStop } = page
      const y = window.scrollY
      if (way > 0) return y < start - 3 ? null : (stops.find((stop) => stop > y + 3) ?? null)
      if (y <= start + 3) return null
      const loose = stops.at(-1) === teaserStop && y > teaserStop + 160
      return loose ? null : (stops.filter((stop) => stop < y - 3).at(-1) ?? null)
    }

    const play = (target: number) => {
      if (!page) return
      const { start, release, teaserStop } = page
      const [low, high] = [Math.min(window.scrollY, target), Math.max(window.scrollY, target)]
      const back = target < window.scrollY ? 0.75 : 1
      let time: number = TIMES.station
      if (low <= start + 3) time = TIMES.sheet
      else if (high > teaserStop + 3) time = TIMES.end
      else if (high > release) time = TIMES.box
      go(target, time * back)
    }

    const busy = (target: EventTarget | null) =>
      Boolean(document.querySelector('dialog[open]')) ||
      (target instanceof Element && Boolean(target.closest('dialog, .site-header')))

    const onWheel = (event: WheelEvent) => {
      const { deltaX, deltaY, timeStamp } = event
      if (!page || event.ctrlKey || Math.abs(deltaX) >= Math.abs(deltaY) || busy(event.target))
        return
      const size = Math.abs(deltaY) * (event.deltaMode === 1 ? 40 : 1)
      // Roda com dentes: sempre múltiplo de 120. O touchpad manda uma fila de valores que diminuem.
      const { wheelDeltaY } = event as WheelEvent & { wheelDeltaY?: number }
      const notch = wheelDeltaY ? Math.abs(wheelDeltaY) % 120 === 0 : event.deltaMode === 1
      const push = notch || timeStamp - lastWheel.at > 160 || size > lastWheel.size * 1.5 + 4
      lastWheel = { at: timeStamp, size }
      if (moving) {
        event.preventDefault()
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
      if (!page || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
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
      if (!touch || !page || event.touches.length > 1) return
      const [finger] = event.touches
      const [x, y] = [touch.x - finger.clientX, touch.y - finger.clientY]
      if (moving || touch.done) {
        if (event.cancelable) event.preventDefault()
        return
      }
      if (Math.abs(x) > Math.abs(y)) return
      const target = stopFrom(Math.sign(y))
      if (target === null || !event.cancelable) return
      event.preventDefault()
      if (Math.abs(y) < 22) return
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
    }

    /** Rolagem solta (barra, embalo do dedo) que parou no meio de uma cena: a cena termina. */
    const onScrollEnd = () => {
      if (moving || touch || !page) return
      const y = window.scrollY
      if (y <= page.start + 3 || y >= page.teaserStop - 3) return
      if (page.stops.some((stop) => Math.abs(stop - y) < 4)) return
      const target = stopFrom(direction)
      if (target !== null) play(target)
    }

    /** Quem volta à capa pelo teclado precisa vê-la inteira. */
    const onFocus = (event: FocusEvent) => {
      if (!page || !(event.target instanceof Element) || !event.target.matches(':focus-visible'))
        return
      if (window.scrollY > page.start + 3) go(page.start, TIMES.focus)
    }

    reach.current = (index) => {
      if (page) go(page.stops[index + 1], TIMES.focus)
    }

    refresh()
    const resize = new ResizeObserver(refresh)
    resize.observe(journey)
    resize.observe(hero)
    window.addEventListener('resize', refresh)
    staged.addEventListener('change', refresh)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('scrollend', onScrollEnd)
    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('keydown', onKey)
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('touchend', onTouchEnd)
    window.addEventListener('touchcancel', onTouchEnd)
    hero.addEventListener('focusin', onFocus)
    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      window.removeEventListener('resize', refresh)
      staged.removeEventListener('change', refresh)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('scrollend', onScrollEnd)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('touchend', onTouchEnd)
      window.removeEventListener('touchcancel', onTouchEnd)
      hero.removeEventListener('focusin', onFocus)
    }
  }, [count])

  /** Leva à estação, para quem chega ao link dela pelo teclado. */
  const goTo = useCallback((index: number) => reach.current(index), [])

  return { ref, active, goTo }
}
