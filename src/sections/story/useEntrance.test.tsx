import { act, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useEntrance } from './useEntrance'

function Scene() {
  const ref = useRef<HTMLDivElement>(null)
  const entrance = useEntrance(ref)
  return (
    <div ref={ref} data-testid="cena">
      {entrance ?? 'parada'}
    </div>
  )
}

/**
 * Simula o navegador: `shows([visível], altura)` avisa quanto da cena apareceu numa janela de 600 px.
 * Vários valores são avisos acumulados, do mais velho ao mais novo, entregues de uma vez.
 */
function fakeBrowser(motion: boolean) {
  let notify: IntersectionObserverCallback = () => {}
  const disconnect = vi.fn()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        notify = callback
      }
      observe = vi.fn()
      disconnect = disconnect
    },
  )
  vi.stubGlobal('matchMedia', () => ({ matches: motion }))
  const shows = (parts: number[], height: number) =>
    act(() => {
      const entries = parts.map((visible) => ({
        isIntersecting: visible > 0,
        intersectionRect: { height: visible },
        boundingClientRect: { height },
        rootBounds: { height: 600 },
      }))
      notify(entries as IntersectionObserverEntry[], {} as IntersectionObserver)
    })
  return { shows, disconnect }
}

describe('entrada das cenas', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('espera fora da tela e toca quando uma boa parte aparece', () => {
    const { shows, disconnect } = fakeBrowser(true)
    render(<Scene />)
    const scene = screen.getByTestId('cena')

    shows([0], 500)
    expect(scene).toHaveTextContent('waiting')
    shows([100], 500)
    expect(scene).toHaveTextContent('waiting')
    shows([250], 500)
    expect(scene).toHaveTextContent('playing')
    expect(disconnect).toHaveBeenCalled()
  })

  it('toca também quando a cena é bem mais alta que a janela', () => {
    const { shows } = fakeBrowser(true)
    render(<Scene />)
    shows([300], 2400)
    expect(screen.getByTestId('cena')).toHaveTextContent('playing')
  })

  it('numa rolagem rápida, com vários avisos juntos, vale o mais novo', () => {
    const { shows } = fakeBrowser(true)
    render(<Scene />)
    shows([0, 100, 500], 500)
    expect(screen.getByTestId('cena')).toHaveTextContent('playing')
  })

  it('fica parada, no estado final, com movimento reduzido', () => {
    fakeBrowser(false)
    render(<Scene />)
    expect(screen.getByTestId('cena')).toHaveTextContent('parada')
  })
})
