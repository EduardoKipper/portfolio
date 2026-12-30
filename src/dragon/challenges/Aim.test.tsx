import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Aim } from './Aim'

const onCue = vi.fn()
const onDone = vi.fn()

function start(level = 0, calm = false) {
  render(
    <Aim
      level={level}
      labels={['Soltar']}
      hint="Dica"
      stage={null}
      calm={calm}
      onCue={onCue}
      onDone={onDone}
    />,
  )
}

const wait = (time: number) => act(() => vi.advanceTimersByTime(time))
const button = () => screen.getByRole('button', { name: 'Soltar' })

describe('Aim', () => {
  beforeEach(() => {
    vi.useFakeTimers({
      toFake: ['performance', 'requestAnimationFrame', 'cancelAnimationFrame', 'setTimeout'],
    })
    onCue.mockClear()
    onDone.mockClear()
  })
  afterEach(() => vi.useRealTimers())

  it('o primeiro acerto é furtivo e conta uma vez só', () => {
    start()
    expect(button()).toHaveFocus()
    wait(2300 / 4)
    fireEvent.pointerDown(button())
    fireEvent.click(button(), { detail: 1 })
    fireEvent.click(button(), { detail: 0 })
    wait(8000)
    expect(onDone.mock.calls).toEqual([[{ success: true, power: 2 }]])
    expect(onCue).toHaveBeenLastCalledWith({ hero: 'attack' })
  })

  it('nas outras rodadas o acerto vale um golpe', () => {
    start(1)
    wait(500)
    fireEvent.click(button(), { detail: 0 })
    expect(onDone.mock.calls).toEqual([[{ success: true }]])
  })

  it('erra com a mira longe do alvo', () => {
    start()
    wait(100)
    fireEvent.pointerDown(button())
    expect(onDone.mock.calls).toEqual([[{ success: false, reason: 'miss' }]])
  })

  it('erra por demora quando ninguém atira', () => {
    start()
    wait(9000)
    expect(onDone.mock.calls).toEqual([[{ success: false, reason: 'late' }]])
  })

  it('com menos movimento, a mira para em cima do alvo por um tempo', () => {
    start(3, true)
    wait(2200)
    fireEvent.pointerDown(button())
    expect(onDone).toHaveBeenCalledWith({ success: true })
  })
})
