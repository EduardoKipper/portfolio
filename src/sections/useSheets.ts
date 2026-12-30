import { useEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { listenToScenes, STAGED } from './sceneScroll'
import './sheets.css'

/*
 * As páginas como uma pilha de folhas: um giro da roda, um gesto ou uma tecla traz a próxima
 * folha por cima da anterior. Quem prende as folhas na tela é o CSS (sheets.css); aqui saem as
 * paradas e a inclinação do papel, sempre a partir da posição da rolagem.
 */

/** Duração em ms: trocar de folha, andar dentro de uma folha alta e ir ao foco do teclado. */
const TIMES = { next: 950, inside: 700, focus: 500 } as const
/** Quanto da tela cada passo anda, no máximo, numa folha mais alta que ela; o resto se repete. */
const STRIDE = 0.8
/** Folha com mais telas de sobra que isto é texto para ler: por dentro, a rolagem é livre. */
const LONG = 1.2
/** Sobra menor que isto, em parte da tela, é só respiro: não vale um giro. */
const SPARE = 0.08
/** Perto do fim da folha livre, em parte da tela, o giro já termina nele. */
const NEAR = 0.3
/** Graus com que a folha chega, para um lado e para o outro, e quanto a de baixo recua. */
const TILT = 1.6
const SINK = 0.05

/** Parte da tela que uma rolagem solta precisa andar para a folha terminar de trocar. */
const CARRY = 0.06

/** Responde logo ao gesto e pousa devagar, como papel solto na mesa. */
const land = (part: number) => 1 - (1 - part) ** 3

const clamp = (value: number) => Math.min(Math.max(value, 0), 1)

/** Paradas de uma folha: do topo até o pé. */
function stopsOf(top: number, extra: number, stage: number) {
  if (extra < stage * SPARE) return [top]
  const steps = extra > stage * LONG ? 1 : Math.ceil(extra / (stage * STRIDE))
  return [top, ...Array.from({ length: steps }, (_, step) => top + (extra * (step + 1)) / steps)]
}

function measure(pile: HTMLElement, sheets: HTMLElement[]) {
  const header = document.querySelector<HTMLElement>('.site-header')?.offsetHeight ?? 0
  const stage = window.innerHeight - header
  const end = document.documentElement.scrollHeight - window.innerHeight
  // Presa, a folha não diz onde está: o lugar dela é a soma das alturas de cima.
  let next = window.scrollY + pile.getBoundingClientRect().top - header
  const groups = sheets.map((sheet) => {
    const height = sheet.offsetHeight
    const extra = Math.max(0, height - stage)
    // Folha mais alta que a tela rola até o pé e só então fica presa.
    sheet.style.setProperty('--sheet-top', `${header - extra}px`)
    const top = next
    next += height
    return stopsOf(top, extra, stage)
  })

  const last = groups[groups.length - 1].at(-1)!
  // Rodapé que cabe numa tela também é uma parada; maior que isso, a rolagem volta a ser livre.
  const closed = end - last > 8 && end - last <= window.innerHeight
  if (closed) groups.push([end])
  return { stage, groups, stops: groups.flat(), last, closed }
}

/** Está no meio de uma folha comprida, longe da ponta para onde vai? */
function isReading({ groups, stage }: ReturnType<typeof measure>, y: number, way: number) {
  return groups.some((group) => {
    const [top, bottom] = [group[0], group.at(-1)!]
    if (bottom - top <= stage * LONG || y < top - 3 || y > bottom + 3) return false
    return (way > 0 ? bottom - y : y - top) > stage * NEAR
  })
}

/**
 * Liga a rolagem em cenas às folhas (.sheet) dentro do elemento. Todas precisam ter a pilha, ou o
 * último elemento dela, como bloco de contenção: é até o fim dele que uma folha fica presa.
 */
export function useSheets() {
  const ref = useRef<HTMLDivElement & HTMLElement>(null)
  const reach = useRef<(target: Element) => void>(() => {})
  const { hash, key } = useLocation()
  const navigation = useNavigationType()

  useEffect(() => {
    const pile = ref.current
    if (!pile || typeof window.matchMedia !== 'function') return
    if (typeof ResizeObserver !== 'function') return
    const sheets = [...pile.querySelectorAll<HTMLElement>('.sheet')]
    const staged = window.matchMedia(STAGED)
    let page: ReturnType<typeof measure> | null = null

    const draw = () => {
      if (!page) return
      const { groups, stage } = page
      const y = window.scrollY
      /** Quanto cada folha já cobriu a anterior. */
      const covered = sheets.map((_, index) => clamp(1 - (groups[index][0] - y) / stage))
      sheets.forEach((sheet, index) => {
        const arriving = index > 0 ? 1 - covered[index] : 0
        const sinking = covered[index + 1] ?? 0
        const side = index % 2 ? 1 : -1
        let transform = ''
        if (sinking > 0 && sinking < 1) {
          const turn = -side * sinking * TILT * 0.5
          transform = `rotate(${turn.toFixed(3)}deg) scale(${(1 - SINK * sinking).toFixed(4)})`
        } else if (arriving > 0 && arriving < 1) {
          transform = `rotate(${(side * arriving * TILT).toFixed(3)}deg)`
        }
        if (sheet.style.transform !== transform) sheet.style.transform = transform
        // A folha em cena e as vizinhas já ficam em camada própria: sem isso, cada quadro da troca
        // pintaria de novo os desenhos inteiros.
        const near = groups[index][0] - y < stage * 1.5 && y - groups[index].at(-1)! < stage * 1.5
        const layer = near ? 'transform' : ''
        if (sheet.style.willChange !== layer) sheet.style.willChange = layer
      })
    }

    const refresh = () => {
      if (staged.matches) {
        page = measure(pile, sheets)
        draw()
        return
      }
      page = null
      sheets.forEach((sheet) => sheet.removeAttribute('style'))
    }

    const stopFrom = (way: number) => {
      if (!page) return null
      const { stops, last, closed } = page
      const y = window.scrollY
      if (isReading(page, y, way)) return null
      if (way > 0) return stops.find((stop) => stop > y + 3) ?? null
      if (!closed && y > last + 160) return null
      return stops.filter((stop) => stop < y - 3).at(-1) ?? null
    }

    const timeTo = (target: number) => {
      const y = window.scrollY
      const inside = page?.groups.some(
        (group) => Math.min(y, target) >= group[0] - 3 && Math.max(y, target) <= group.at(-1)! + 3,
      )
      return inside ? TIMES.inside : TIMES.next
    }

    /** Rolagem solta que parou entre duas folhas: a troca termina na direção em que ia. */
    const settle = (direction: number) => {
      if (!page) return null
      const y = window.scrollY
      const { groups } = page
      const next = groups.findIndex((group) => group[0] > y + 3)
      if (next < 1) return null
      const [before, after] = [groups[next - 1].at(-1)!, groups[next][0]]
      if (y <= before + 3) return null
      const moved = (direction > 0 ? y - before : after - y) > page.stage * CARRY
      return direction > 0 === moved ? after : before
    }

    const scenes = listenToScenes({ stopFrom, timeTo, settle, draw, ease: land })

    /** Quem chega pelo teclado a uma folha coberta, ou a um ponto fora da tela, precisa vê-lo. */
    const onFocus = ({ target }: FocusEvent) => {
      if (!page || !(target instanceof Element) || !target.matches(':focus-visible')) return
      const index = sheets.findIndex((sheet) => sheet.contains(target))
      if (index < 0) return
      const group = page.groups[index]
      const box = target.getBoundingClientRect()
      const y = window.scrollY
      const uncovered = y >= group[0] - 3 && y <= group.at(-1)! + 3
      if (
        uncovered &&
        box.top >= window.innerHeight - page.stage &&
        box.bottom <= window.innerHeight
      )
        return
      const inside = box.top + box.height / 2 - sheets[index].getBoundingClientRect().top
      const wanted = group[0] + inside - page.stage / 2
      const stop = Math.min(Math.max(wanted, group[0]), group.at(-1)!)
      if (Math.abs(stop - window.scrollY) > 3) scenes.go(stop, TIMES.focus)
    }

    // Presa, a folha parece já estar na tela, e o navegador não rolaria até ela.
    reach.current = (target) => {
      const sheet = target.closest('.sheet') ?? target.querySelector('.sheet')
      const index = sheets.findIndex((item) => item === sheet)
      if (page && index >= 0) window.scrollTo({ top: page.groups[index][0], behavior: 'instant' })
    }

    refresh()
    const resize = new ResizeObserver(refresh)
    resize.observe(pile)
    sheets.forEach((sheet) => resize.observe(sheet))
    pile.addEventListener('focusin', onFocus)
    window.addEventListener('resize', refresh)
    staged.addEventListener('change', refresh)
    return () => {
      scenes.stop()
      resize.disconnect()
      pile.removeEventListener('focusin', onFocus)
      window.removeEventListener('resize', refresh)
      staged.removeEventListener('change', refresh)
    }
  }, [])

  // Link para uma parte da página. Ao voltar, vale a posição guardada pelo navegador.
  useEffect(() => {
    const target = hash && navigation !== 'POP' && document.getElementById(hash.slice(1))
    if (target) reach.current(target)
  }, [hash, key, navigation])

  return ref
}
