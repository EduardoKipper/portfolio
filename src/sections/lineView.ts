/* Medidas da linha de produção vista de lado, em pixels do desenho: o chão é y 0 e o alto, negativo. */

/** Distância entre estações. */
export const GAP = 760

/** Quadro que sempre cabe na tela; o que passa dele para os lados aparece se houver espaço. */
export const FRAME = { left: -200, top: -456, w: 400, h: 480 } as const

/** Altura do tapete, por onde os papéis e as caixas andam. */
export const BELT = -98
/** Comprimento de um módulo da esteira. */
export const BELT_STEP = 190

/** Piso das passarelas, acima das caixas que passam na esteira. */
export const LOFT = -164
export const LOFT_FLOOR = 138

/** Boca de saída da máquina, medida a partir do centro dela. */
export const MACHINE_EXIT = 104

/** Painel de lâmpadas na frente da máquina. */
export const PANEL = { x: -134, y: -232, w: 122, h: 100 } as const

export const stationX = (index: number) => index * GAP

/** Distribui as lâmpadas numa grade, de cima para baixo; `size` é o raio de cada uma. */
export function lampSpots(amount: number) {
  const columns = Math.ceil(Math.sqrt(amount * 1.2))
  const rows = Math.ceil(amount / columns)
  const [cellW, cellH] = [PANEL.w / columns, PANEL.h / rows]
  return Array.from({ length: amount }, (_, index) => ({
    x: Math.round(PANEL.x + ((index % columns) + 0.5) * cellW),
    y: Math.round(PANEL.y + (Math.floor(index / columns) + 0.5) * cellH),
    size: Math.min(cellW, cellH, 34) * 0.33,
  }))
}

/** Mesas da equipe: até três lado a lado; daí em diante, dois andares, e as mesas encolhem. */
export function deskSpots(amount: number) {
  const floors = amount > 3 ? 2 : 1
  const columns = Math.ceil(amount / floors)
  const scale = Math.min(1, 5 / columns)
  const step = 122 * scale
  const spots = Array.from({ length: amount }, (_, index) => {
    const floor = Math.floor(index / columns)
    return {
      x: ((index % columns) - (columns - 1) / 2) * step,
      y: LOFT - floor * LOFT_FLOOR,
    }
  })
  return { floors, scale, spots, width: columns * step + 26 }
}

/** Distância entre um item e o próximo, na esteira. */
export const ITEM_STEP = 168
/** Posição do primeiro item em --s 0: ele só encosta em cada máquina quando ela já está montada. */
export const ITEM_START = 32

/** Papel em que a folha da capa se transforma (useJourney.ts) e a largura da folha ao cair. */
export const SHEET_ITEM = 1
export const SHEET_WIDTH = 46

/** Momento, depois da última estação, em que uma caixa chega ao fim da esteira. */
export const LAST_BOX = 0.85
/** Fim da esteira, medido a partir da última estação. */
export const BELT_END = ITEM_START - 2 * ITEM_STEP + LAST_BOX * GAP

/**
 * Velocidade da parede em relação à linha, quando a câmera anda: mais longe, ela anda menos. O mesmo
 * número é o --pace do palco em Highlights.css.
 */
export const WALL_PACE = 0.7

/** Recortes de papel atrás das estações, na ordem delas, com o pé no chão e o meio em x 0. */
export const PAPER_CUTS = [
  '-22,-424 88,-402 168,-330 206,-222 180,-112 104,-34 6,-2 -102,-24 -178,-98 -210,-206 -186,-318 -112,-396',
  '-246,-392 226,-430 252,-22 -262,-2',
  '-292,-292 -44,-448 284,-352 246,-20 -238,-2',
  '-272,-2 -84,-420 26,-446 286,-14',
]
