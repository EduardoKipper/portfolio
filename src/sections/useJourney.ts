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
import { listenToScenes, STAGED } from './sceneScroll'

/*
 * A página inicial em cenas: um giro da roda, um gesto ou uma tecla toca a cena inteira até a
 * próxima parada (sceneScroll.ts). A rolagem continua sendo a única verdade, e o desenho sai dela: a
 * barra, o foco do teclado e o botão de voltar funcionam como em qualquer página. Sem JavaScript, com movimento
 * reduzido ou em janela baixa, vale a versão parada (a mesma condição está em journey.css).
 */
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
const TIMES = { cover: 800, sheet: 2600, station: 2000, box: 2300, end: 900, focus: 700 } as const

/** Capa que passa da tela menos que isto, em parte dela, não gasta um gesto só para mostrar o pé. */
const SPARE = 0.08
/** Quanto da tela cada gesto anda numa capa mais alta que ela. */
const STRIDE = 0.8

/** Distância do olho à folha, em pixels: quanto menor, mais ela se deita. */
const EYE = 1300
const TILT = 1.12
const SPIN = -0.34

type Point = { x: number; y: number }

const clamp = (value: number, min = 0, max = 1) => Math.min(Math.max(value, min), max)
const mix = (from: number, to: number, part: number) => from + (to - from) * part
const smooth = (value: number) => value * value * (3 - 2 * value)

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
  /** A capa alta também anda por gestos: o embalo do dedo não pode derrubar a folha junto. */
  const coverSteps = start > height * SPARE ? Math.ceil(start / (height * STRIDE)) : 0
  const cover = Array.from({ length: coverSteps }, (_, i) => (start * i) / coverSteps)
  const stops = [
    ...cover,
    coverSteps ? start : 0,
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
    /** Quantas paradas vêm antes da primeira estação. */
    firstStation: coverSteps + 1,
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

    /** A folha: a capa inteira encolhe e se deita sobre o papel que anda na esteira. */
    const drawSheet = (part: number, s: number) => {
      if (!page) return
      const { origin, scale, from, full, heroSize, paperWidth } = page
      const held = part > 0 && part < 1
      // A camada fica pronta antes: criada no primeiro quadro, ela travava o começo da queda.
      hero.style.willChange = part < 1 ? 'transform, opacity' : ''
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

    /** Próxima parada nessa direção; nula quando a rolagem é livre (capa alta e fim da página). */
    const stopFrom = (way: number) => {
      if (!page) return null
      const { stops, teaserStop } = page
      const y = window.scrollY
      if (way > 0) return stops.find((stop) => stop > y + 3) ?? null
      const loose = stops.at(-1) === teaserStop && y > teaserStop + 160
      return loose ? null : (stops.filter((stop) => stop < y - 3).at(-1) ?? null)
    }

    const timeTo = (target: number) => {
      if (!page) return 0
      const { start, release, teaserStop } = page
      const [low, high] = [Math.min(window.scrollY, target), Math.max(window.scrollY, target)]
      const back = target < window.scrollY ? 0.75 : 1
      let time: number = TIMES.station
      if (high <= start + 3) time = TIMES.cover
      else if (low <= start + 3) time = TIMES.sheet
      else if (high > teaserStop + 3) time = TIMES.end
      else if (high > release) time = TIMES.box
      return time * back
    }

    /** Rolagem solta que parou no meio de uma cena: a cena termina na direção em que ia. */
    const settle = (direction: number) => {
      if (!page) return null
      const y = window.scrollY
      if (y <= page.start + 3 || y >= page.teaserStop - 3) return null
      if (page.stops.some((stop) => Math.abs(stop - y) < 4)) return null
      return stopFrom(direction)
    }

    const scenes = listenToScenes({ stopFrom, timeTo, settle, draw })

    /** Quem volta à capa pelo teclado precisa vê-la inteira. */
    const onFocus = (event: FocusEvent) => {
      if (!page || !(event.target instanceof Element) || !event.target.matches(':focus-visible'))
        return
      if (window.scrollY > page.start + 3) scenes.go(page.start, TIMES.focus)
    }

    reach.current = (index) => {
      if (page) scenes.go(page.stops[index + page.firstStation], TIMES.focus)
    }

    refresh()
    const resize = new ResizeObserver(refresh)
    resize.observe(journey)
    resize.observe(hero)
    window.addEventListener('resize', refresh)
    staged.addEventListener('change', refresh)
    hero.addEventListener('focusin', onFocus)
    return () => {
      scenes.stop()
      resize.disconnect()
      window.removeEventListener('resize', refresh)
      staged.removeEventListener('change', refresh)
      hero.removeEventListener('focusin', onFocus)
    }
  }, [count])

  /** Leva à estação, para quem chega ao link dela pelo teclado. */
  const goTo = useCallback((index: number) => reach.current(index), [])

  return { ref, active, goTo }
}
