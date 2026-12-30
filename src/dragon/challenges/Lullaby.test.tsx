import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { playNote } from '../../lib/pianoSound'
import { Lullaby } from './Lullaby'

vi.mock('../../lib/pianoSound', () => ({ playNote: vi.fn(), unlockSound: vi.fn() }))

beforeEach(() => {
  vi.mocked(playNote).mockClear()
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
/** Espera antes de cada nota da primeira frase, e a tecla dela. */
const SONG: [number, string][] = [
  [1400, '1'],
  [430, 'd'],
  [430, '3'],
  [1290, '1'],
  [430, '1'],
  [860, 'j'],
]

function setup(calm = false) {
  const onDone = vi.fn()
  const onCue = vi.fn()
  render(
    <Lullaby
      level={0}
      labels={['A', 'B', 'C', 'D']}
      hint="dica"
      stage={null}
      calm={calm}
      onCue={onCue}
      onDone={onDone}
    />,
  )
  return { onDone, onCue }
}

test('tocar a frase no tempo acerta e deixa o dragão com sono', () => {
  const { onDone, onCue } = setup()
  SONG.forEach(([time, key]) => {
    wait(time)
    fireEvent.keyDown(window, { key })
  })
  wait(5000)
  expect(vi.mocked(playNote).mock.calls.flat()).toEqual([64, 64, 67, 64, 64, 67])
  expect(onCue).toHaveBeenCalledWith({ dragon: 'drowsy' })
  expect(onDone).toHaveBeenCalledTimes(1)
  expect(onDone).toHaveBeenCalledWith({ success: true })
})

test('uma nota perdida ainda passa', () => {
  const { onDone } = setup()
  SONG.forEach(([time, key], index) => {
    wait(time)
    if (index !== 2) fireEvent.keyDown(window, { key })
  })
  wait(5000)
  expect(onDone).toHaveBeenCalledTimes(1)
  expect(onDone).toHaveBeenCalledWith({ success: true })
})

test('sem tocar, perde uma vez só', () => {
  const { onDone } = setup()
  wait(12000)
  expect(onDone).toHaveBeenCalledTimes(1)
  expect(onDone).toHaveBeenCalledWith({ success: false, reason: 'miss' })
})

test('fora do tempo soa meio tom abaixo', () => {
  setup()
  wait(600)
  fireEvent.keyDown(window, { key: '1' })
  expect(playNote).toHaveBeenCalledWith(63)
})

test('com menos movimento, cada tecla tem a sua janela', () => {
  const { onDone } = setup(true)
  wait(1600)
  SONG.forEach(([, key]) => {
    fireEvent.keyDown(window, { key })
    wait(880)
  })
  expect(onDone).toHaveBeenCalledTimes(1)
  expect(onDone).toHaveBeenCalledWith({ success: true })
})
