import { describe, expect, it } from 'vitest'
import { endingOf, fightReducer, HEARTS, levelOf, newFight, SCALES, type Fight } from './fight'
import type { ChallengeResult } from './types'

const round = (fight: Fight, result: ChallengeResult) =>
  fightReducer(fightReducer(fight, { type: 'answer', result }), { type: 'next' })

const hit: ChallengeResult = { success: true }
const miss: ChallengeResult = { success: false, reason: 'late' }

describe('luta com o dragão', () => {
  it('vence quem acerta uma vez por escama', () => {
    let fight = newFight()
    for (let count = 0; count < SCALES; count += 1) {
      expect(endingOf(fight, 'warrior')).toBeNull()
      fight = round(fight, hit)
    }
    expect(fight.turn).toBe('over')
    expect(endingOf(fight, 'warrior')).toBe('beaten')
  })

  it('perde quem erra uma vez por coração', () => {
    let fight = newFight()
    for (let count = 0; count < HEARTS; count += 1) fight = round(fight, miss)
    expect(endingOf(fight, 'bard')).toBe('lost')
  })

  it('o bardo vence sem ferir o dragão', () => {
    let fight = newFight()
    for (let count = 0; count < SCALES; count += 1) fight = round(fight, hit)
    expect(endingOf(fight, 'bard')).toBe('slept')
  })

  it('o tiro furtivo tira duas escamas e nunca passa de zero', () => {
    let fight = round(newFight(), { success: true, power: 2 })
    expect(fight.scales).toBe(SCALES - 2)
    fight = round(round(fight, hit), { success: true, power: 2 })
    expect(fight.scales).toBe(0)
  })

  it('só o acerto deixa a rodada mais difícil', () => {
    const missed = round(newFight(), miss)
    expect(levelOf(missed)).toBe(0)
    expect(missed.round).toBe(1)
    expect(levelOf(round(missed, hit))).toBe(1)
  })

  it('conta uma resposta só por rodada', () => {
    const answered = fightReducer(newFight(), { type: 'answer', result: miss })
    expect(fightReducer(answered, { type: 'answer', result: miss })).toBe(answered)
  })
})
