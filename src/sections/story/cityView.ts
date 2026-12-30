/*
 * De onde se olha a cidade: de lado, como num desenho em papel. A planta (cityPlan.ts) continua
 * vista de cima; aqui ela vira tela. A rodovia fica na horizontal e a rua do bairro, que na planta
 * vai para o fundo, sobe o morro para a esquerda.
 */

export const VIEW = { w: 1200, h: 850 } as const

/** Pixels por unidade ao longo da rodovia. */
export const SCALE = 78
const ORIGIN = { x: 520, y: 600 } as const
const DEPTH = { x: 92, y: 70 } as const

export const project = (x: number, y: number): [number, number] => [
  ORIGIN.x + SCALE * x + DEPTH.x * y,
  ORIGIN.y + DEPTH.y * y,
]

/** Lugar na planta que aparece em `screenX`, numa certa profundidade. */
export const planX = (screenX: number, y: number) => (screenX - ORIGIN.x - DEPTH.x * y) / SCALE

/** Quanto se anda na tela a cada unidade andada nessa direção. */
export function courseOf(heading: number): [number, number] {
  const angle = (heading * Math.PI) / 180
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
  return [SCALE * dx + DEPTH.x * dy, DEPTH.y * dy]
}

const round = (value: number) => Math.round(value * 100) / 100

/**
 * Inclinação de um carro, desenhado virado para a esquerda. Quando ele dá meia-volta no alto do
 * morro, a figura estreita e abre do outro lado, como um papel que vira.
 */
export function leanOf(heading: number): string {
  const [dx, dy] = courseOf(heading)
  const turn = Math.min(1, Math.max(0.12, Math.abs(dx) / 34)) * (dx < 0 ? 1 : -1)
  const slope = (Math.atan2(-dy, Math.max(Math.abs(dx), 40)) * 180) / Math.PI
  return `rotate(${round(turn > 0 ? slope : -slope)}) scale(${round(turn)} 1)`
}
