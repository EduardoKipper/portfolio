import { afterEach, expect, it, vi } from 'vitest'
import {
  cueSound,
  isMuted,
  playSound,
  setMuted,
  SOUND_NAMES,
  stopSounds,
  turnSound,
} from './sounds'
import { CLASSES } from './types'

afterEach(() => vi.unstubAllGlobals())

it('sem WebAudio, a luta segue em silêncio', () => {
  vi.stubGlobal('AudioContext', undefined)
  expect(() => {
    SOUND_NAMES.forEach(playSound)
    stopSounds()
  }).not.toThrow()
})

it('no mudo nada toca, e a escolha fica guardada', () => {
  const created = vi.fn()
  vi.stubGlobal(
    'AudioContext',
    class {
      constructor() {
        created()
        throw new Error('sem som')
      }
    },
  )
  setMuted(true)
  playSound('fire')
  expect(created).not.toHaveBeenCalled()
  expect(localStorage.getItem('dragon-sound')).toBe('off')

  setMuted(false)
  playSound('fire')
  expect(isMuted()).toBe(false)
  expect(created).toHaveBeenCalled()
  expect(localStorage.getItem('dragon-sound')).toBeNull()
})

it('cada classe acerta com um som próprio', () => {
  const hits = CLASSES.map((hero) => turnSound(hero, 'hit', null))
  expect(new Set(hits).size).toBe(CLASSES.length)
})

it('o dragão ruge no erro, cai quando perde e ronca quando dorme', () => {
  expect(turnSound('archer', 'hurt', null)).toBe('fire')
  expect(turnSound('archer', 'over', 'beaten')).toBe('fall')
  expect(turnSound('bard', 'over', 'slept')).toBe('snore')
  expect(turnSound('warrior', 'over', 'lost')).toBe('snore')
  expect(turnSound('warrior', 'challenge', null)).toBeNull()
})

it('os avisos dos desafios soam só para quem têm som', () => {
  expect(cueSound('warrior', { dragon: 'inhale' })).toBe('inhale')
  expect(cueSound('warrior', { hero: 'block' })).toBe('parry')
  expect(cueSound('archer', { hero: 'attack' })).toBe('release')
  expect(cueSound('sorcerer', { hero: 'attack' })).toBeNull()
  expect(cueSound('bard', { dragon: 'drowsy' })).toBeNull()
})
