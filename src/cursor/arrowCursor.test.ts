import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startArrowCursor, toggleArrowCursor } from './arrowCursor'

/** O jsdom não tem popover, animações nem tamanho de janela. */
let calm: { matches: boolean; change: () => void }

function point(type: string, target: Element, options: PointerEventInit = {}) {
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, pointerType: 'mouse', button: 0, ...options }),
  )
}

const layer = () => document.querySelector('.arrow-cursor')

describe('cursor em forma de flecha', () => {
  beforeEach(() => {
    calm = { matches: false, change: () => {} }
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return calm.matches
      },
      addEventListener: (_: string, listener: () => void) => {
        calm.change = listener
      },
    }))
    Object.assign(HTMLElement.prototype, {
      showPopover: vi.fn(),
      hidePopover: vi.fn(),
      animate: vi.fn(),
    })
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000)
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(700)
    document.body.innerHTML = '<p>texto</p><a href="/x"><b>link</b></a><input /><button>ok</button>'
  })

  afterEach(() => {
    localStorage.clear()
    calm.matches = true
    calm.change()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('só esconde o cursor do sistema quando o mouse se move', () => {
    startArrowCursor()
    expect(layer()).toHaveAttribute('data-away')
    expect(document.documentElement).not.toHaveAttribute('data-cursor')

    point('pointermove', document.body, { clientX: 100, clientY: 80 })
    expect(layer()).not.toHaveAttribute('data-away')
    expect(document.documentElement).toHaveAttribute('data-cursor', 'arrow')
  })

  it('acende sobre o que é clicável e apaga fora dali', () => {
    startArrowCursor()
    point('pointerover', document.querySelector('b')!)
    expect(layer()).toHaveAttribute('data-lit')
    point('pointerover', document.querySelector('p')!)
    expect(layer()).not.toHaveAttribute('data-lit')
    point('pointerover', document.querySelector('button')!)
    expect(layer()).toHaveAttribute('data-lit')
  })

  it('dá lugar à barra de texto do sistema nos campos e sai de cena no toque', () => {
    startArrowCursor()
    const input = document.querySelector('input')!
    point('pointerover', input)
    point('pointermove', input, { clientX: 10, clientY: 10 })
    expect(layer()).toHaveAttribute('data-away')

    point('pointerover', document.body)
    point('pointermove', document.body, { clientX: 20, clientY: 20 })
    expect(layer()).not.toHaveAttribute('data-away')
    point('pointerdown', document.body, { pointerType: 'touch' })
    expect(layer()).toHaveAttribute('data-away')
  })

  it('solta faíscas quando o botão do mouse é solto, e só o principal', () => {
    startArrowCursor()
    point('pointermove', document.body, { clientX: 50, clientY: 50 })
    point('pointerdown', document.body, { button: 2 })
    point('pointerup', document.body, { button: 2 })
    expect(HTMLElement.prototype.animate).not.toHaveBeenCalled()
    point('pointerdown', document.body)
    point('pointerup', document.body)
    expect(HTMLElement.prototype.animate).toHaveBeenCalled()
  })

  it('desarma o arco se o botão foi solto fora da janela', () => {
    startArrowCursor()
    point('pointermove', document.body, { clientX: 50, clientY: 50 })
    point('pointerdown', document.body)
    point('pointermove', document.body, { clientX: 60, clientY: 50, buttons: 0 })
    point('pointerup', document.body)
    expect(HTMLElement.prototype.animate).not.toHaveBeenCalled()
  })

  it('dá lugar ao cursor do sistema para quem preferir, e lembra da escolha', () => {
    startArrowCursor()
    toggleArrowCursor()
    expect(layer()).not.toBeInTheDocument()
    expect(document.documentElement).toHaveAttribute('data-cursor', 'system')

    startArrowCursor()
    expect(layer()).not.toBeInTheDocument()

    toggleArrowCursor()
    expect(layer()).toBeInTheDocument()
    expect(document.documentElement).not.toHaveAttribute('data-cursor')
  })

  it('não existe para quem pede menos movimento, mesmo que peça com a página aberta', () => {
    startArrowCursor()
    point('pointermove', document.body, { clientX: 5, clientY: 5 })
    calm.matches = true
    calm.change()
    expect(layer()).not.toBeInTheDocument()
    expect(document.documentElement).not.toHaveAttribute('data-cursor')
  })
})
