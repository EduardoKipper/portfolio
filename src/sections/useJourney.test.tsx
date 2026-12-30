import { act, cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LocaleContext } from '../i18n/LocaleContext'
import { getContent } from '../i18n/content'
import { HomePage } from '../pages/HomePage'

/*
 * O jsdom não tem layout: as medidas abaixo fazem o papel de uma janela de 1000 x 864, com o
 * cabeçalho de 64. Cada passo da linha tem 1000 de rolagem.
 */
const HEADER = 64
const STAGE = 800
const STEP = 1000
const count = getContent('pt').home.highlights.items.length
const lineHeight = STAGE + (count + 0.5) * STEP
const teaserStop = lineHeight
const end = teaserStop + 500

let scroll = 0
/** Quanto a capa passa da tela, como no celular. */
let extra = 0

function layout(element: Element) {
  if (element.matches('.hero')) return { top: HEADER, height: STAGE + extra }
  if (element.matches('.line')) return { top: HEADER + extra, height: lineHeight }
  if (element.matches('.line__stage, .line__svg')) return { top: HEADER + scroll, height: STAGE }
  if (element.matches('.teaser, .teaser__bush')) return { top: HEADER + teaserStop, height: STAGE }
  return { top: HEADER, height: 0 }
}

function renderHome(motion: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: motion === query.includes('no-preference'),
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  const router = createMemoryRouter([
    {
      element: (
        <LocaleContext value="pt">
          <Outlet context={{ openPalette: () => {} }} />
        </LocaleContext>
      ),
      children: [{ path: '*', element: <HomePage /> }],
    },
  ])
  return render(<RouterProvider router={router} />)
}

/** Um dente da roda do mouse. */
function wheel(way: number) {
  const event = new WheelEvent('wheel', { deltaY: way * 100, bubbles: true, cancelable: true })
  Object.defineProperty(event, 'wheelDeltaY', { value: way * -120 })
  act(() => void window.dispatchEvent(event))
  return event
}

const wait = (time: number) => act(() => vi.advanceTimersByTime(time))
const shown = () =>
  [...document.querySelectorAll<HTMLElement>('.line__result')].map((item) => item.dataset.active)

describe('página inicial em cenas', () => {
  beforeEach(() => {
    scroll = 0
    extra = 0
    vi.useFakeTimers()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
    vi.stubGlobal('scrollTo', ({ top }: { top: number }) => {
      scroll = top
    })
    vi.stubGlobal('innerHeight', HEADER + STAGE)
    vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scroll)
    vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(end + HEADER + STAGE)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1000)
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
      this: HTMLElement,
    ) {
      return layout(this).height
    })
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const { top, height } = layout(this)
      return new DOMRect(0, top - scroll, 1000, height)
    })
    const style = window.getComputedStyle
    vi.stubGlobal('getComputedStyle', (element: Element) =>
      element.matches('.line__stage') ? { top: `${HEADER}px` } : style(element),
    )
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('leva um giro da roda até a próxima cena, e os dentes a mais não pulam etapa', () => {
    renderHome(true)
    expect(shown()).toEqual(Array(count).fill('false'))
    const events = [wheel(1), wheel(1), wheel(1)]
    events.forEach((event) => expect(event.defaultPrevented).toBe(true))
    wait(4000)
    expect(scroll).toBe(STEP)
    expect(shown()[0]).toBe('true')
    expect(document.querySelector<HTMLElement>('.hero')!.style.opacity).toBe('0')
  })

  it('na capa mais alta que a tela, o primeiro giro só mostra o pé dela', () => {
    extra = 300
    renderHome(true)
    wheel(1)
    wait(4000)
    expect(scroll).toBe(300)
    wheel(1)
    wait(4000)
    expect(scroll).toBe(300 + STEP)
    for (const stop of [300, 0]) {
      wheel(-1)
      wait(4000)
      expect(scroll).toBe(stop)
    }
  })

  it('percorre todas as cenas, acorda a moita e volta', () => {
    renderHome(true)
    const stops = [...Array.from({ length: count }, (_, i) => (i + 1) * STEP), teaserStop, end]
    for (const stop of stops) {
      wheel(1)
      wait(4000)
      expect(scroll).toBe(stop)
    }
    expect(document.querySelector('.journey')).toHaveAttribute('data-landed')
    // No fim da página não há outra cena: a roda volta a ser do navegador.
    expect(wheel(1).defaultPrevented).toBe(false)
    for (const stop of [...stops.slice(0, -1).reverse(), 0]) {
      wheel(-1)
      wait(4000)
      expect(scroll).toBe(stop)
    }
    expect(document.querySelector<HTMLElement>('.hero')!.style.opacity).toBe('')
  })

  it('também anda pelo teclado, sem tomar a tecla de quem está num botão', () => {
    renderHome(true)
    const press = (target: Element, key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      act(() => void target.dispatchEvent(event))
      return event
    }
    expect(press(screen.getAllByRole('button')[0], ' ').defaultPrevented).toBe(false)
    expect(press(document.body, 'PageDown').defaultPrevented).toBe(true)
    wait(4000)
    expect(scroll).toBe(STEP)
    press(document.body, 'ArrowUp')
    wait(4000)
    expect(scroll).toBe(0)
  })

  it('com movimento reduzido mostra tudo parado e não toca na rolagem', () => {
    renderHome(false)
    expect(shown()).toEqual(Array(count).fill(undefined))
    expect(wheel(1).defaultPrevented).toBe(false)
    wait(1000)
    expect(scroll).toBe(0)
  })
})
