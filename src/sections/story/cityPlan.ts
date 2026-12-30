import { planX } from './cityView'

/*
 * Planta da cidade, em unidades do mundo (x e y no chão; cityView.ts diz como ela aparece na tela).
 * Na origem, a única rua do bairro encontra a rodovia; quanto maior o y, mais perto de quem olha.
 * Direções em graus, de x para y: 180 anda para a esquerda e 270 sobe para o bairro.
 */

/** Retângulo ocupado no chão. */
export interface Footprint {
  x0: number
  x1: number
  y0: number
  y1: number
}

const lot = (x: number, y: number, w: number, d: number): Footprint => ({
  x0: x,
  x1: x + w,
  y0: y,
  y1: y + d,
})

/* ---- Ruas ---- */

/** Centro de cada faixa da rodovia, do lado do bairro para o lado do centro. */
const LANES = { exit: 0.46, fast: 1.14, backFast: 2.38, back: 3.06 } as const

/**
 * Segunda saída do bairro, que só existe depois de uma flechada no começo da fila. Continua a rua
 * da frente até fora da cena.
 */
export const SECOND_EXIT = lot(2.3, -4.3, 8.6, 0.8)

/* ---- Trânsito ---- */

/** Comprimento de cada modelo. */
export const LENGTH = { sedan: 0.9, hatch: 0.76, suv: 0.86, pickup: 0.98, truck: 1.62 } as const

export type Model = keyof typeof LENGTH

/** Trecho reto de uma faixa. As distâncias são contadas do começo da fila para trás. */
export interface Stretch {
  from: number
  to: number
  /** Posição a `from` de distância. */
  x: number
  y: number
  /** Para onde os carros andam, em graus. */
  heading: number
}

export type Spot = readonly [x: number, y: number]

/** Liga os pontos de uma faixa, da frente para trás. */
export function lane(spots: Spot[], start = 0): Stretch[] {
  let from = start
  return spots.slice(1).map(([x, y], index) => {
    const [aheadX, aheadY] = spots[index]
    const start = from
    from += Math.hypot(x - aheadX, y - aheadY)
    const angle = (Math.atan2(aheadY - y, aheadX - x) * 180) / Math.PI
    return { from: start, to: from, x: aheadX, y: aheadY, heading: (Math.round(angle) + 360) % 360 }
  })
}

export interface Pose {
  x: number
  y: number
  /** Para onde o carro aponta, em graus. */
  heading: number
}

/** Lugar e direção de um carro a essa distância do começo da fila. */
export function poseAt(stretches: Stretch[], distance: number): Pose {
  const { from, x, y, heading } =
    stretches.find(({ to }) => to > distance) ?? stretches[stretches.length - 1]
  const angle = (heading * Math.PI) / 180
  const ahead = from - distance
  return { x: x + ahead * Math.cos(angle), y: y + ahead * Math.sin(angle), heading }
}

/** Mão direita da rua do bairro, para quem sobe. */
export const EXIT_LANE = 0.32
/** Mão direita da rua da frente do bairro e da segunda saída, para quem vai embora. */
export const WAY_OUT = -3.73
const TURN = { radius: 0.75, steps: 5 } as const

/** Curva da rodovia para a rua do bairro, da rua para trás. */
const turn = Array.from({ length: TURN.steps + 1 }, (_, step): Spot => {
  const angle = (step / TURN.steps) * (Math.PI / 2)
  return [
    EXIT_LANE + TURN.radius * (1 - Math.cos(angle)),
    LANES.exit - TURN.radius * (1 - Math.sin(angle)),
  ]
})

export const lanes = {
  /** Faixa da direita: sobe pela rua do bairro, contorna a esquina e volta pela rodovia. */
  exit: lane([[EXIT_LANE, -3.08], ...turn, [60, LANES.exit]]),
  /** Faixa da esquerda: parada atrás de quem tenta furar a fila na última hora. */
  fast: lane([
    [2.2, 0.76],
    [3, 1.1],
    [3.6, LANES.fast],
    [60, LANES.fast],
  ]),
  /** Sentido contrário, livre. */
  backFast: lane([
    [40, LANES.backFast],
    [-60, LANES.backFast],
  ]),
  back: lane([
    [40, LANES.back],
    [-60, LANES.back],
  ]),
}

type LaneName = keyof typeof lanes

export interface Car extends Footprint {
  kind: 'car'
  model: Model
  lane: LaneName
  /** Distância do centro do carro parado até o começo da fila. */
  stop: number
  /** Ordem de chegada. */
  order: number
  /** Quando a fila anda, passa por dentro do bairro; os outros seguem pela rodovia. */
  through: boolean
}

/**
 * Espaço em que o carro anda, e não só onde ele para: assim a ordem de pintura vale durante todo o
 * trajeto. Quem passa pelo bairro só fica atrás de alguma coisa na rua da frente; os outros ocupam
 * a própria faixa da rodovia.
 */
const sweep = (name: LaneName, through: boolean): Footprint =>
  through
    ? { x0: EXIT_LANE - 0.2, x1: 60, y0: WAY_OUT - 0.2, y1: WAY_OUT + 0.2 }
    : { x0: -60, x1: 60, y0: LANES[name] - 0.2, y1: LANES[name] + 0.2 }

const GAP = 0.18

interface Queue {
  name: LaneName
  /** Ordem de chegada do primeiro. */
  first: number
  /** Quantos, a partir do primeiro, querem passar pelo bairro. */
  through: number
}

/** Cada carro para atrás do anterior; `[modelo, folga]` muda a distância entre os dois. */
function queue({ name, first, through }: Queue, models: (Model | [Model, number])[]): Car[] {
  let rear = -GAP
  return models.map((entry, index) => {
    const [model, gap] = Array.isArray(entry) ? entry : [entry, GAP]
    const stop = rear + gap + LENGTH[model] / 2
    rear = stop + LENGTH[model] / 2
    const isThrough = index < through
    return {
      kind: 'car',
      model,
      lane: name,
      stop,
      order: first + index,
      through: isThrough,
      ...sweep(name, isThrough),
    }
  })
}

const free = (name: LaneName, model: Model, x: number, order: number): Car => ({
  kind: 'car',
  model,
  lane: name,
  stop: 40 - x,
  order,
  through: false,
  ...sweep(name, false),
})

export const cars: Car[] = [
  ...queue({ name: 'exit', first: 0, through: 8 }, [
    'sedan',
    'hatch',
    'suv',
    ['hatch', 0.24],
    ['sedan', 0.3],
    // A folga que o espertinho da outra faixa viu
    ['pickup', 0.56],
    'sedan',
    'hatch',
    // Caminhão não cabe nas ruas do bairro: ele e os de trás só querem a rodovia livre
    'truck',
    'suv',
  ]),
  ...queue({ name: 'fast', first: 5, through: 1 }, [
    // O espertinho
    'hatch',
    'suv',
    'sedan',
    'hatch',
    'pickup',
    'sedan',
  ]),
  free('backFast', 'sedan', 1.6, 0),
  free('back', 'suv', 3.3, 1),
  free('backFast', 'hatch', -4.4, 2),
]

/* ---- Marcador e construções ---- */

interface Marker extends Footprint {
  kind: 'marker'
}

/** Onde a saída encontra o bairro: é ali que o problema começa. */
export const marker: Marker = { kind: 'marker', ...lot(-0.1, -3.5, 0.2, 0.1) }

/** Pé do alfinete e centro do círculo. */
export const markerSpot = [0, -3.45] as const

/** Peça que fica parada num lugar; `shape` é o nome do desenho dela em cityShapes.ts. */
export interface Prop extends Footprint {
  kind: 'house' | 'tower' | 'tree'
  shape: string
  x: number
  y: number
  size: number
}

/** Põe a peça em `screenX` na tela, a essa profundidade. */
function prop(kind: Prop['kind'], shape: string, screenX: number, y: number, size = 1): Prop {
  const x = planX(screenX, y)
  return { kind, shape, x, y, size, ...lot(x - 0.3, y - 0.02, 0.6, 0.04) }
}

/** Alto do morro, atrás da rua da frente do bairro. */
const HILLTOP = -3.98

export const houses: Prop[] = [
  prop('house', 'house-1', 34, HILLTOP, 1.12),
  prop('house', 'house-2', 122, HILLTOP, 1.2),
  prop('house', 'house-3', 276, HILLTOP, 1.12),
  prop('house', 'house-1', 344, HILLTOP, 0.98),
]

/** Prédio largo, na tela: a ponte passa por trás dele, e ali os carros somem de vista. */
export const WIDE_TOWER = { at: 960, left: 164 } as const

/** O centro, entre o morro e a rodovia. */
const DOWNTOWN = -0.55

const props: Prop[] = [
  ...houses,
  prop('tree', 'tree', 80, HILLTOP - 0.05, 0.9),
  prop('tree', 'tree', 232, HILLTOP - 0.05, 1.05),
  prop('tree', 'tree', 390, HILLTOP + 0.04, 0.6),
  prop('tower', 'tower-low', 770, DOWNTOWN - 0.1),
  prop('tower', 'tower-left', 700, DOWNTOWN),
  prop('tower', 'tower-right', 1184, DOWNTOWN - 0.1),
  prop('tower', 'tower-wide', WIDE_TOWER.at, DOWNTOWN),
  prop('tree', 'tree', 652, DOWNTOWN + 0.2, 0.8),
  prop('tree', 'tree', 1140, DOWNTOWN + 0.3, 0.95),
]

/* ---- Ordem de pintura ---- */

/** `first` fica atrás de `second` e pode ser encoberto por ele. */
export const isBehind = (first: Footprint, second: Footprint) => first.y1 <= second.y0

/** De trás para a frente: cada peça entra depois de todas as que ela pode encobrir. */
function paintOrder<T extends Footprint>(pieces: T[]): T[] {
  const seen = new Set<T>()
  const order: T[] = []
  const paint = (piece: T) => {
    if (seen.has(piece)) return
    seen.add(piece)
    pieces.filter((other) => isBehind(other, piece)).forEach(paint)
    order.push(piece)
  }
  pieces.forEach(paint)
  return order
}

export type Piece = Car | Marker | Prop

export const pieces: Piece[] = paintOrder<Piece>([...props, marker, ...cars])
