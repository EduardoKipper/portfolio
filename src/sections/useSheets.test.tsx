import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Link, MemoryRouter } from 'react-router'
import { useSheets } from './useSheets'

/* O jsdom não tem layout: janela de 800, sem cabeçalho, e as folhas com estas alturas. */
const STAGE = 800
let heights = [800, 1200, 800]
/** A segunda folha é mais alta que a tela: tem uma parada no topo e outra no pé. */
const STOPS = [800, 1200, 2000, 2400]
let scroll = 0

function Page() {
  const ref = useSheets()
  return (
    <div ref={ref}>
      <Link to="#folha-0">voltar</Link>
      {heights.map((_, index) => (
        <div key={index} className="sheet" id={`folha-${index}`} />
      ))}
    </div>
  )
}

function open(motion: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches: motion,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  render(<Page />, { wrapper: MemoryRouter })
}

function wheel(way: number) {
  const event = new WheelEvent('wheel', { deltaY: way * 100, cancelable: true })
  Object.defineProperty(event, 'wheelDeltaY', { value: way * -120 })
  act(() => void window.dispatchEvent(event))
  act(() => vi.advanceTimersByTime(2000))
  return event
}

beforeEach(() => {
  scroll = 0
  heights = [800, 1200, 800]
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
  vi.stubGlobal('innerHeight', STAGE)
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => scroll)
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2400 + STAGE)
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, -scroll, 1000, 2800),
  )
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return heights[[...document.querySelectorAll('.sheet')].indexOf(this)] ?? 0
  })
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('um giro traz a próxima folha, e a folha alta aparece até o pé', () => {
  open(true)
  for (const stop of STOPS) {
    wheel(1)
    expect(scroll).toBe(stop)
  }
  expect(wheel(1).defaultPrevented).toBe(false)
  for (const stop of [...STOPS.slice(0, -1).reverse(), 0]) {
    wheel(-1)
    expect(scroll).toBe(stop)
  }
})

it('no meio do caminho a folha chega torta, e a rolagem solta termina a troca', () => {
  open(true)
  const rest = (y: number) => {
    scroll = y
    act(() => void window.dispatchEvent(new Event('scrollend')))
    act(() => vi.advanceTimersByTime(2000))
    return scroll
  }
  scroll = 400
  act(() => void window.dispatchEvent(new Event('scroll')))
  act(() => vi.advanceTimersByTime(50))
  const [first, second] = document.querySelectorAll<HTMLElement>('.sheet')
  expect(first.style.transform).toContain('scale')
  expect(second.style.transform).toContain('rotate')
  expect(rest(500)).toBe(800)
  expect(second.style.transform).toBe('')
  expect(rest(1350)).toBe(2000)
  expect(rest(1000)).toBe(1000)
})

it('numa folha comprida a rolagem é livre até perto do pé', () => {
  heights = [800, 2400, 800]
  open(true)
  wheel(1)
  expect(scroll).toBe(800)
  expect(wheel(1).defaultPrevented).toBe(false)
  scroll = 2250
  wheel(1)
  expect(scroll).toBe(2400)
  wheel(1)
  expect(scroll).toBe(3200)
})

it('sobra de poucos pixels não gasta um giro', () => {
  heights = [820, 800, 800]
  open(true)
  wheel(1)
  expect(scroll).toBe(820)
})

it('link para uma folha já coberta volta até ela', () => {
  open(true)
  wheel(1)
  expect(scroll).toBe(800)
  fireEvent.click(screen.getByRole('link'))
  expect(scroll).toBe(0)
})

/** Um gesto do dedo; `bend` é o quanto ele anda de lado, como o polegar faz. */
function swipe(way: number, time = 2000, bend = 0) {
  const at = (part: number) => ({ clientX: 200 + bend * part, clientY: 400 - way * 200 * part })
  const fire = (type: string, part: number) => {
    const event = new Event(type, { bubbles: true, cancelable: true })
    Object.assign(event, { touches: type === 'touchend' ? [] : [at(part)] })
    act(() => void window.dispatchEvent(event))
    return event
  }
  fire('touchstart', 0)
  const moves = [0.05, 0.3, 0.6, 1].map((part) => fire('touchmove', part))
  fire('touchend', 1)
  act(() => vi.advanceTimersByTime(time))
  return moves
}

it('cada gesto do dedo anda uma parada, para baixo e para cima, mesmo em curva', () => {
  open(true)
  expect(swipe(1).every((move) => move.defaultPrevented)).toBe(true)
  expect(scroll).toBe(800)
  swipe(1, 2000, 150)
  expect(scroll).toBe(1200)
  swipe(-1, 2000, 150)
  expect(scroll).toBe(800)
  swipe(-1)
  expect(scroll).toBe(0)
})

it('gesto no meio da troca não se perde: o mesmo sentido toca a seguinte, o contrário volta', () => {
  open(true)
  swipe(1, 200)
  swipe(1, 4000)
  expect(scroll).toBe(1200)
  swipe(1, 200)
  expect(scroll).toBeGreaterThan(1200)
  swipe(-1, 4000)
  expect(scroll).toBe(1200)
})

it('com movimento reduzido a rolagem é a do navegador', () => {
  open(false)
  expect(wheel(1).defaultPrevented).toBe(false)
  expect(scroll).toBe(0)
})
