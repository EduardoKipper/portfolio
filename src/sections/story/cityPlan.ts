/*
 * Planta da cidade, em unidades do mundo (x e y no chão; ver isometric.ts). Na origem, a única rua
 * do bairro encontra a rodovia: o bairro fica em y negativo e o centro, do outro lado da rodovia.
 * Direções em graus, de x para y: 180 sobe para a esquerda na tela e 270 sobe para a direita.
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

export const HIGHWAY = lot(-18, 0, 40, 3.52)
export const MEDIAN = lot(-18, 1.54, 40, 0.44)
/** Centro de cada faixa da rodovia, do lado do bairro para o lado do centro. */
const LANES = { exit: 0.46, fast: 1.14, backFast: 2.38, back: 3.06 } as const

/** A única rua que liga o bairro à rodovia, até o meio da rua em que ela chega. */
export const EXIT = lot(-0.66, -3.9, 1.32, 3.9)
/** Faixa de parada no fim dela. */
export const STOP_LINE = -3.2

export const streets: Footprint[] = [
  EXIT,
  // Bairro: um anel de ruas que só se liga ao resto da cidade pela saída
  lot(-3.1, -4.3, 5.5, 0.8),
  lot(-3.1, -7.5, 5.5, 0.8),
  lot(-3.1, -7.5, 0.8, 4),
  lot(1.6, -7.5, 0.8, 4),
  // Centro
  lot(-18, 6.4, 40, 0.8),
  lot(1.9, 3.3, 0.8, 14),
  lot(8.7, 3.3, 0.8, 14),
]

/**
 * Segunda saída do bairro, que só existe depois de uma flechada no começo da fila. Continua a rua
 * da frente até fora da cena.
 */
export const SECOND_EXIT = lot(2.3, -4.3, 7.2, 0.8)

/** Encontro de uma rua com a rodovia: centro, meia largura, lado e raio das esquinas. */
export interface Mouth {
  x: number
  half: number
  side: 'bairro' | 'centro'
  radius: number
}

export const mouths: Mouth[] = [
  { x: 0, half: EXIT.x1, side: 'bairro', radius: 0.5 },
  { x: 2.3, half: 0.4, side: 'centro', radius: 0.35 },
  { x: 9.1, half: 0.4, side: 'centro', radius: 0.35 },
]

/** Campinho de futebol, ao lado do bairro. */
export const FIELD = lot(-5.4, -3, 2.5, 1.6)

/* ---- Trânsito ---- */

export const LENGTH = { sedan: 0.9, hatch: 0.76, suv: 0.86, pickup: 0.98, truck: 1.62 } as const

export type Model = keyof typeof LENGTH

interface Shell {
  width: number
  /** Altura do capô. */
  belt: number
  /** Vidros: do capô até o teto, que é mais curto e estreito. */
  cabin: { low: [back: number, front: number]; high: [back: number, front: number]; z: number }
}

/** Carroceria de cada carro; o caminhão tem desenho próprio. */
export const shells: Record<Exclude<Model, 'truck'>, Shell> = {
  sedan: { width: 0.38, belt: 0.18, cabin: { low: [-0.35, 0.21], high: [-0.23, 0.06], z: 0.31 } },
  hatch: { width: 0.37, belt: 0.18, cabin: { low: [-0.36, 0.19], high: [-0.32, 0.04], z: 0.32 } },
  suv: { width: 0.4, belt: 0.21, cabin: { low: [-0.41, 0.21], high: [-0.385, 0.08], z: 0.38 } },
  pickup: { width: 0.4, belt: 0.21, cabin: { low: [-0.1, 0.29], high: [-0.07, 0.15], z: 0.38 } },
}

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
    'sedan',
    'hatch',
  ]),
  ...queue({ name: 'fast', first: 5, through: 1 }, [
    // O espertinho
    'hatch',
    'suv',
    'sedan',
    'hatch',
    'pickup',
    'sedan',
    'suv',
    'sedan',
    'hatch',
  ]),
  free('backFast', 'sedan', 1.7, 0),
  free('back', 'suv', 6.3, 1),
  free('backFast', 'hatch', 10.2, 2),
]

/* ---- Marcador, construções e árvores ---- */

interface Marker extends Footprint {
  kind: 'marker'
}

/** Onde a saída encontra o bairro: é ali que o problema começa. */
export const marker: Marker = { kind: 'marker', ...lot(-0.1, -4, 0.2, 0.2) }

/** Pé do alfinete e centro do círculo. */
export const markerSpot = [0, -3.9, 0] as const

export interface Tower extends Footprint {
  kind: 'tower'
  h: number
  /** Cor das paredes: uma das classes city__paint em CityScene.css. */
  paint: 'sand' | 'clay' | 'slate' | 'cream'
  /** Largura e altura de cada janela, com a moldura. */
  pane: readonly [width: number, height: number]
  roof?: 'mast' | 'deck'
  /** Redondo, com andares em faixas. */
  round?: boolean
  /** Toldo na loja do térreo. */
  shop?: boolean
}

const tower = (place: Footprint, shape: Omit<Tower, 'kind' | keyof Footprint>): Tower => ({
  kind: 'tower',
  ...place,
  ...shape,
})

const towers: Tower[] = [
  // Entre a rodovia e a avenida
  tower(lot(-2.7, 4.2, 1.3, 1.4), { h: 1.5, paint: 'sand', pane: [0.34, 0.36] }),
  tower(lot(-0.8, 4.2, 1.5, 1.6), { h: 2.5, paint: 'slate', pane: [0.34, 0.36], roof: 'deck' }),
  tower(lot(3.3, 4.2, 1.3, 1.3), { h: 1.7, shop: true, paint: 'clay', pane: [0.6, 0.3] }),
  tower(lot(5.1, 4.3, 1.4, 1.3), { h: 1.2, shop: true, paint: 'sand', pane: [0.34, 0.36] }),
  tower(lot(7, 4.3, 1.1, 1.3), { h: 0.8, paint: 'cream', pane: [0.34, 0.36] }),
  tower(lot(10.1, 4.3, 1.3, 1.2), { h: 1.1, shop: true, paint: 'clay', pane: [0.5, 0.3] }),
  // Depois da avenida
  tower(lot(3.2, 7.6, 1.5, 1.5), { h: 4.7, paint: 'sand', pane: [0.3, 0.36], roof: 'mast' }),
  tower(lot(5.2, 7.6, 1.3, 1.4), { h: 3.1, paint: 'cream', pane: [0.34, 0.36], round: true }),
  tower(lot(7, 7.6, 1.2, 1.2), { h: 1.9, shop: true, paint: 'clay', pane: [0.5, 0.3] }),
]

export interface House extends Footprint {
  kind: 'house'
  /** Direção da cumeeira. */
  ridge: 'x' | 'y'
  /** Tem alguém em casa. */
  lit: boolean
  /** O que ela tem de diferente das vizinhas. */
  roof?: 'slate' | 'taupe'
  chimney?: boolean
  /** Alguém na janela, olhando a fila. */
  watcher?: boolean
}

type Quirks = Pick<House, 'roof' | 'chimney' | 'watcher'>

const house = (
  place: Footprint,
  ridge: House['ridge'],
  lit = false,
  quirks: Quirks = {},
): House => ({
  kind: 'house',
  ...place,
  ridge,
  lit,
  ...quirks,
})

/** Altura das paredes das casas. */
export const WALLS = 0.6
/** Inclinação do telhado, acima de 45°: a água de trás não aparece. */
export const PITCH = 1.06

export function houseHeight({ x0, x1, y0, y1, ridge }: House): number {
  return WALLS + (PITCH * (ridge === 'x' ? y1 - y0 : x1 - x0)) / 2
}

export const houses: House[] = [
  house(lot(-2.4, -8.6, 1, 0.85), 'x'),
  house(lot(-0.8, -8.7, 0.9, 0.95), 'y', true, { chimney: true }),
  house(lot(-1.95, -6.5, 1, 0.8), 'x'),
  house(lot(0.35, -6.5, 1, 0.8), 'x', false, { roof: 'slate' }),
  house(lot(-2, -5.3, 0.85, 0.8), 'y', true, { roof: 'taupe' }),
  house(lot(-0.75, -5.3, 1, 0.8), 'x'),
  house(lot(0.6, -5.3, 0.85, 0.8), 'y'),
  house(lot(-4.4, -5.6, 0.95, 0.95), 'y', true, { chimney: true }),
  house(lot(-2.5, -3.15, 1, 0.85), 'x', false, { roof: 'slate', chimney: true }),
  house(lot(1.75, -3.15, 0.9, 0.85), 'y', true, { watcher: true }),
]

interface Tree extends Footprint {
  kind: 'tree'
  /** Pé da árvore. */
  x: number
  y: number
  /** Qual das copas desenhadas. */
  crown: number
  size: number
}

const tree = (x: number, y: number, crown: number, size = 1): Tree => ({
  kind: 'tree',
  ...lot(x - 0.2 * size, y - 0.2 * size, 0.4 * size, 0.4 * size),
  x,
  y,
  crown,
  size,
})

const trees: Tree[] = [
  tree(-5.2, -5.2, 0, 1.1),
  tree(-3.7, -6.5, 1, 0.85),
  tree(-0.5, -6.1, 0, 0.8),
  tree(-6.1, -2.7, 2, 1.1),
  tree(-6, -1.5, 0, 0.9),
  tree(-4.9, -0.5, 1),
  tree(-3.4, -0.45, 2, 0.9),
  tree(-2.2, -0.75, 0, 0.9),
  tree(-1.3, -1.3, 1),
  tree(2.1, -1.5, 0),
  tree(2.4, -0.7, 1, 0.85),
  tree(3.5, -1, 2, 1.1),
  tree(3.4, -2.8, 0, 1.1),
  tree(4.7, -1.2, 1, 0.9),
  tree(5.6, -0.8, 2, 1.1),
  tree(3.2, -5.2, 0),
  tree(3.4, -6.5, 1, 0.9),
]

/* ---- Vida no bairro ---- */

/** Varal no quintal da casa ao lado do campinho. */
interface Laundry extends Footprint {
  kind: 'laundry'
}

const laundry: Laundry = { kind: 'laundry', ...lot(-4.75, -4.32, 1.4, 0.08) }

/** Carro largado torto na grama: o dono está jogando bola. */
interface Abandoned extends Footprint {
  kind: 'abandoned'
  x: number
  y: number
  heading: number
}

const abandoned: Abandoned = {
  kind: 'abandoned',
  ...lot(-5.05, -3.85, 0.9, 0.6),
  x: -4.6,
  y: -3.55,
  heading: 158,
}

/** Postes e gente na calçada. */
interface Prop extends Footprint {
  kind: 'lamp' | 'person'
  x: number
  y: number
}

const prop = (kind: Prop['kind'], x: number, y: number): Prop => ({
  kind,
  ...lot(x - 0.04, y - 0.04, 0.08, 0.08),
  x,
  y,
})

const props: Prop[] = [
  prop('lamp', -6.6, -0.14),
  prop('lamp', -3.6, -0.14),
  prop('lamp', 3, -0.14),
  prop('lamp', 6, -0.14),
  prop('lamp', -1.1, 3.68),
  prop('lamp', 4.9, 3.68),
  prop('lamp', 8.3, 3.68),
  prop('person', 1.15, 3.72),
  prop('person', 1.35, 3.8),
  prop('person', 3.3, 3.72),
  prop('person', 6.75, 3.76),
  prop('person', -0.95, -2.6),
]

/* ---- Ordem de pintura ---- */

/** `first` fica atrás de `second` e pode ser encoberto por ele. */
export function isBehind(first: Footprint, second: Footprint): boolean {
  const besides =
    first.x1 - first.y0 <= second.x0 - second.y1 || second.x1 - second.y0 <= first.x0 - first.y1
  return !besides && (first.x1 <= second.x0 || first.y1 <= second.y0)
}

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

export type Piece = Abandoned | Car | House | Laundry | Marker | Prop | Tower | Tree

export const pieces: Piece[] = paintOrder<Piece>([
  ...houses,
  ...trees,
  marker,
  ...cars,
  ...towers,
  laundry,
  abandoned,
  ...props,
])
