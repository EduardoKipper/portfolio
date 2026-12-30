import type { Dot, Pencil, Shade } from './story/pencil'

/* Formas pequenas da linha de produção, além dos planos retos de story/pencil.ts. */

/** Círculo do lápis: retas curtas com quinas. */
export const round = (x: number, y: number, radius: number, sides = 9, turn = 0.3): Dot[] =>
  Array.from({ length: sides }, (_, index) => {
    const angle = turn + (index / sides) * Math.PI * 2
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]
  })

/**
 * Plano com o contorno num traço só, que dá a volta sem levantar o lápis. É o que serve para peças
 * pequenas e redondas: com um traço por lado, como nos planos grandes, elas sairiam picotadas.
 */
export function blob(
  pencil: Pencil,
  corners: Dot[],
  shade: Shade,
  { edge = 0.8, ...tone }: { edge?: number; angle?: number; orange?: boolean } = {},
) {
  pencil.plane(corners, shade, { ...tone, edge: 0 })
  if (shade !== 4) pencil.line([...corners, corners[0]], { weight: edge, loose: false })
}
