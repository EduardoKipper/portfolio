import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useSheets } from './useSheets'

/* O jsdom não tem layout: janela de 800, sem cabeçalho, e as folhas com estas alturas. */
const STAGE = 800
const HEIGHTS = [800, 1200, 800]
/** A segunda folha é mais alta que a tela: tem uma parada no topo e outra no pé. */
const STOPS = [800, 1200, 2000, 2400]
let scroll = 0

function Page() {
  const ref = useSheets()
  return (
    <div ref={ref}>
      {HEIGHTS.map((_, index) => (
        <div key={index} className="sheet" />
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
  render(<Page />)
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
    return HEIGHTS[[...document.querySelectorAll('.sheet')].indexOf(this)] ?? 0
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

it('no meio do caminho a folha chega torta, e a rolagem solta termina na mais próxima', () => {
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
  expect(rest(1350)).toBe(1200)
  expect(rest(1000)).toBe(1000)
})

it('com movimento reduzido a rolagem é a do navegador', () => {
  open(false)
  expect(wheel(1).defaultPrevented).toBe(false)
  expect(scroll).toBe(0)
})
