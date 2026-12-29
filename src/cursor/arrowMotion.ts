/*
 * Movimento da flecha que serve de cursor, sem DOM. A ponta está sempre no ponteiro do mouse; aqui
 * se calcula para onde fica a cauda. Ângulos em radianos, no sentido horário da tela.
 */

/** Cauda para baixo e para a direita: parada, a flecha tem a pose de um cursor comum. */
export const REST = Math.PI / 4

/** Comprimento da flecha, em px, da ponta à cauda. */
export const LENGTH = 36

/** Força com que ela volta à pose de descanso, por segundo, com o mouse devagar. */
const RESTORE = 9

/** Velocidade, em px/s, a partir da qual ela começa a voar na direção do movimento. */
const FLIGHT_SPEED = 350

/** Quanto tempo a cauda vibra depois do impacto, em segundos. */
export const TWANG_TIME = 0.45

/** A cauda é arrastada pela ponta, como um reboque pelo carro. */
export function trail(angle: number, dx: number, dy: number): number {
  return Math.atan2(Math.sin(angle) * LENGTH - dy, Math.cos(angle) * LENGTH - dx)
}

/** Menor giro que leva de um ângulo ao outro, entre -π e π. */
export function turn(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from))
}

/** Devagar vence a pose de descanso, para mirar com calma; depressa quem manda é o arrasto. */
export function settle(angle: number, speed: number, seconds: number): number {
  const rate = RESTORE / (1 + (speed / FLIGHT_SPEED) ** 2)
  return REST + turn(REST, angle) * Math.exp(-rate * seconds)
}

/** Giro da cauda enquanto vibra, com a ponta cravada no alvo. */
export function twang(seconds: number): number {
  if (seconds < 0 || seconds > TWANG_TIME) return 0
  return 0.22 * Math.exp(-seconds / 0.1) * Math.sin(2 * Math.PI * 11 * seconds)
}
