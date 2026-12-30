import type { ChallengeResult, ClassId } from './types'

/*
 * Regras da luta, sem tela: cada rodada é um desafio e um golpe. Quem acerta tira uma escama do
 * dragão; quem erra perde um coração. Só o acerto deixa a rodada seguinte mais difícil.
 */

export const HEARTS = 3
export const SCALES = 4

/** Como a luta terminou; o rodapé do site muda conforme isso. */
export type Ending = 'slept' | 'beaten' | 'lost'

export interface Fight {
  hearts: number
  scales: number
  /** Muda a cada rodada, mesmo quando a dificuldade não muda. */
  round: number
  turn: 'challenge' | 'hit' | 'hurt' | 'over'
  last: ChallengeResult | null
}

export type FightAction = { type: 'answer'; result: ChallengeResult } | { type: 'next' }

export const newFight = (): Fight => ({
  hearts: HEARTS,
  scales: SCALES,
  round: 0,
  turn: 'challenge',
  last: null,
})

export const levelOf = ({ scales }: Fight) => Math.min(SCALES - scales, SCALES - 1)

export function fightReducer(fight: Fight, action: FightAction): Fight {
  if (action.type === 'answer') {
    if (fight.turn !== 'challenge') return fight
    const { result } = action
    return result.success
      ? {
          ...fight,
          turn: 'hit',
          scales: Math.max(0, fight.scales - (result.power ?? 1)),
          last: result,
        }
      : { ...fight, turn: 'hurt', hearts: fight.hearts - 1, last: result }
  }
  if (fight.turn !== 'hit' && fight.turn !== 'hurt') return fight
  if (fight.scales === 0 || fight.hearts === 0) return { ...fight, turn: 'over' }
  return { ...fight, turn: 'challenge', round: fight.round + 1 }
}

/** O bardo é o único que vence sem ferir ninguém. */
export function endingOf(fight: Fight, hero: ClassId): Ending | null {
  if (fight.turn !== 'over') return null
  if (fight.hearts === 0) return 'lost'
  return hero === 'bard' ? 'slept' : 'beaten'
}
