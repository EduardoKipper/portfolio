import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Parry } from './Parry'

const onCue = vi.fn()
const onDone = vi.fn()

function start(level = 0, calm = false) {
  render(
    <Parry
      level={level}
      labels={['Aparar']}
      hint="Dica"
      stage={null}
      calm={calm}
      onCue={onCue}
      onDone={onDone}
    />,
  )
}

const wait = (time: number) => act(() => vi.advanceTimersByTime(time))
const button = () => screen.getByRole('button', { name: 'Aparar' })

/** Com o sorteio em zero, o aviso vem em 500 ms. */
const WARNING = 500

describe('Parry', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout'],
    })
    vi.spyOn(Math, 'random').mockReturnValue(0)
    onCue.mockClear()
    onDone.mockClear()
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('acerta no encontro dos anéis e conta o toque uma vez só', () => {
    start()
    expect(button()).toHaveFocus()
    wait(WARNING + 1150)
    expect(onCue).toHaveBeenCalledWith({ dragon: 'inhale' })
    fireEvent.pointerDown(button())
    fireEvent.click(button(), { detail: 1 })
    fireEvent.click(button(), { detail: 0 })
    wait(3000)
    expect(onDone.mock.calls).toEqual([[{ success: true }]])
    expect(onCue).toHaveBeenLastCalledWith({ hero: 'block' })
  })

  it('ignora o toque antes do aviso e erra no toque adiantado', () => {
    start()
    wait(200)
    fireEvent.pointerDown(button())
    expect(onDone).not.toHaveBeenCalled()
    wait(WARNING + 400)
    fireEvent.click(button(), { detail: 0 })
    wait(3000)
    expect(onDone.mock.calls).toEqual([[{ success: false, reason: 'early' }]])
  })

  it('erra por demora quando ninguém toca', () => {
    start()
    wait(4000)
    expect(onDone.mock.calls).toEqual([[{ success: false, reason: 'late' }]])
  })

  it('na finta, o encontro atrasa', () => {
    start(2)
    wait(WARNING + 900 + 350)
    fireEvent.pointerDown(button())
    expect(onDone).toHaveBeenCalledWith({ success: true })
  })

  it('com menos movimento, a janela é maior', () => {
    start(3, true)
    wait(WARNING + 720 + 800)
    fireEvent.pointerDown(button())
    expect(onDone).toHaveBeenCalledWith({ success: true })
  })
})
