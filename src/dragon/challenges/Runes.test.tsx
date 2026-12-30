import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { Runes } from './Runes'

const labels = ['Chama', 'Cristal', 'Raio', 'Lua']

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'performance',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  })
})
afterEach(() => {
  vi.useRealTimers()
})

const wait = (time: number) => act(() => vi.advanceTimersByTime(time))
/** Vez da pessoa na primeira rodada: três runas depois da espera. */
const WATCH = 2500

function setup() {
  const onDone = vi.fn()
  const onCue = vi.fn()
  const { container } = render(
    <Runes
      level={0}
      labels={labels}
      hint="dica"
      stage={null}
      calm={false}
      onCue={onCue}
      onDone={onDone}
    />,
  )
  wait(1)
  const spoken = container.querySelector('[aria-live]')?.textContent?.split(', ') ?? []
  return { onDone, onCue, sequence: spoken.map((name) => labels.indexOf(name)) }
}

test('repetir a sequência acerta, e uma vez só', () => {
  const { onDone, onCue, sequence } = setup()
  expect(sequence).toHaveLength(3)
  // Durante a mostra as pedras não respondem
  fireEvent.keyDown(window, { key: String(sequence[0] + 1) })
  wait(WATCH)
  expect(onCue).toHaveBeenCalledWith({ dragon: 'inhale' })
  const buttons = screen.getAllByRole('button')
  // Toque com o clique que vem junto conta uma vez
  fireEvent.pointerDown(buttons[sequence[0]], { button: 0 })
  fireEvent.click(buttons[sequence[0]], { detail: 1 })
  fireEvent.click(buttons[sequence[1]], { detail: 0 })
  fireEvent.keyDown(window, { key: String(sequence[2] + 1) })
  wait(20000)
  expect(onDone).toHaveBeenCalledTimes(1)
  expect(onDone).toHaveBeenCalledWith({ success: true })
})

test('runa errada perde', () => {
  const { onDone, sequence } = setup()
  wait(WATCH)
  fireEvent.keyDown(window, { key: String(((sequence[0] + 1) % 4) + 1) })
  wait(20000)
  expect(onDone).toHaveBeenCalledTimes(1)
  expect(onDone).toHaveBeenCalledWith({ success: false, reason: 'miss' })
})

test('o pavio acaba', () => {
  const { onDone } = setup()
  wait(WATCH + 5600)
  expect(onDone).not.toHaveBeenCalled()
  wait(5000)
  expect(onDone).toHaveBeenCalledTimes(1)
  expect(onDone).toHaveBeenCalledWith({ success: false, reason: 'late' })
})
