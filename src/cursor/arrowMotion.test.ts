import { describe, expect, it } from 'vitest'
import { REST, settle, trail, turn, twang, TWANG_TIME } from './arrowMotion'

const FRAME = 1 / 60
const degrees = (from: number, to: number) => Math.abs((turn(from, to) * 180) / Math.PI)

/** Arrasta a flecha em linha reta e devolve para onde ficou a cauda. */
function fly(directionX: number, directionY: number, speed: number, seconds: number): number {
  let angle = REST
  for (let time = 0; time < seconds; time += FRAME) {
    angle = trail(angle, directionX * speed * FRAME, directionY * speed * FRAME)
    angle = settle(angle, speed, FRAME)
  }
  return angle
}

describe('movimento da flecha', () => {
  it.each([
    ['direita', 1, 0, Math.PI],
    ['esquerda', -1, 0, 0],
    ['cima', 0, -1, Math.PI / 2],
    ['baixo', 0, 1, -Math.PI / 2],
  ])('depressa, voa de ponta para a %s', (_, x, y, tail) => {
    expect(degrees(fly(x, y, 1500, 0.4), tail)).toBeLessThan(8)
  })

  it('devagar, fica perto da pose de descanso para mirar com calma', () => {
    for (const [x, y] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      expect(degrees(fly(x, y, 60, 2), REST)).toBeLessThan(16)
  })

  it('parada, volta à pose de descanso em menos de um segundo', () => {
    let angle = REST + Math.PI * 0.9
    for (let time = 0; time < 0.9; time += FRAME) angle = settle(angle, 0, FRAME)
    expect(degrees(angle, REST)).toBeLessThan(1)
  })

  it('vibra pouco depois do impacto e para', () => {
    const shakes = Array.from({ length: 60 }, (_, index) => twang((index / 59) * TWANG_TIME))
    expect(Math.max(...shakes.map(Math.abs))).toBeLessThan(0.25)
    expect(Math.min(...shakes)).toBeLessThan(0)
    expect(twang(0)).toBe(0)
    expect(twang(TWANG_TIME + 0.01)).toBe(0)
  })
})
