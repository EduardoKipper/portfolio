import { blob, round } from './lineStrokes'
import { sketch, type Dot, type Mark, type Pencil, type Shade } from './story/pencil'

/*
 * Quem trabalha na linha, de perfil e virado para a direita, com a origem no chão, sob o quadril.
 * Corpo de planos retos: calça, camisa com manga, rosto com nariz e queixo, cabelo.
 */

/** Braço ou perna: a dobra do meio e a largura em cada ponto. */
export function limb(path: Dot[], widths: number[]): Dot[] {
  const sides = path.map(([x, y], index): [Dot, Dot] => {
    const [before, after] = [
      path[Math.max(index - 1, 0)],
      path[Math.min(index + 1, path.length - 1)],
    ]
    const long = Math.hypot(after[0] - before[0], after[1] - before[1]) || 1
    const half = widths[index] / 2
    const [nx, ny] = [
      (-(after[1] - before[1]) / long) * half,
      ((after[0] - before[0]) / long) * half,
    ]
    return [
      [x + nx, y + ny],
      [x - nx, y - ny],
    ]
  })
  return [...sides.map(([left]) => left), ...sides.map(([, right]) => right).reverse()]
}

type Hair = 'short' | 'long' | 'bun' | 'curly'

interface Look {
  shirt: Shade
  trousers: Shade
  hair: Hair
  beard?: boolean
}

/** Cabeça de perfil, com o pescoço em `at`; `facing` −1 vira para trás. */
function drawHead(pencil: Pencil, [x, y]: Dot, { hair, beard }: Look, facing: 1 | -1 = 1) {
  const at = (...dots: Dot[]): Dot[] => dots.map(([dx, dy]) => [x + dx * facing, y + dy])
  if (hair === 'long') blob(pencil, at([-7, -21], [-1, -20], [-1, 5], [-8, 7], [-11, -6]), 4)
  blob(pencil, at([-4, 3], [-4, -8], [4, -7], [5, 3]), 1, { edge: 0.7 })
  blob(
    pencil,
    at([-5, -18], [2, -24], [9, -21], [10, -15], [13, -11], [10, -9], [9, -4], [3, -2], [-4, -8]),
    0,
    { edge: 0.9 },
  )
  if (beard)
    blob(pencil, at([0, -10], [4, -8], [10, -8], [9, -3], [3, 0], [-2, -6]), 3, { edge: 0.6 })
  const shade: Shade = hair === 'curly' ? 3 : 4
  if (hair === 'curly') {
    blob(
      pencil,
      at(
        [11, -21],
        [9, -28],
        [2, -32],
        [-6, -30],
        [-11, -23],
        [-10, -13],
        [-5, -7],
        [-1, -13],
        [2, -19],
      ),
      shade,
      { edge: 0.8 },
    )
  } else {
    blob(
      pencil,
      at(
        [12, -20],
        [8, -27],
        [0, -29],
        [-7, -25],
        [-9, -16],
        [-6, -7],
        [-2, -9],
        [-1, -16],
        [4, -21],
      ),
      shade,
    )
  }
  if (hair === 'bun') blob(pencil, at([-6, -26], [-9, -33], [-16, -31], [-16, -24], [-10, -21]), 4)
  // Olho e orelha
  pencil.line(at([6.5, -16.5], [6.8, -13]), { weight: 0.9, strong: true, loose: false })
  pencil.line(at([-2, -13], [0.5, -14.5], [0, -10]), { weight: 0.6, loose: false })
}

interface Arm {
  elbow: Dot
  hand: Dot
}

function drawArm(pencil: Pencil, shoulder: Dot, { elbow, hand }: Arm, shirt: Shade) {
  // Manga dobrada no antebraço: a mão e o punho são papel.
  const cuff: Dot = [elbow[0] + (hand[0] - elbow[0]) * 0.45, elbow[1] + (hand[1] - elbow[1]) * 0.45]
  blob(pencil, limb([cuff, hand], [6, 5.5]), 0, { edge: 0.7 })
  blob(pencil, round(hand[0], hand[1], 4, 6), 0, { edge: 0.7 })
  blob(pencil, limb([shoulder, elbow, cuff], [11, 9.5, 8]), shirt, { angle: 0.4, edge: 0.8 })
}

interface Pose {
  near: Arm
  far: Arm
  /** Quanto o tronco se inclina para a frente. */
  lean?: number
  facing?: 1 | -1
}

function drawShoe(pencil: Pencil, x: number, y = 0) {
  blob(
    pencil,
    [
      [x - 5, y],
      [x - 5, y - 8],
      [x + 3, y - 8],
      [x + 12, y - 3],
      [x + 12, y + 1],
    ],
    4,
  )
}

/** Sentada numa cadeira de escritório. */
function drawSitting(pencil: Pencil, look: Look, { near, far, lean = 4, facing }: Pose) {
  const neck: Dot = [lean, -84]
  // Cadeira
  pencil.line(
    [
      [-2, -34],
      [-2, -9],
    ],
    { strong: true, loose: false },
  )
  pencil.line(
    [
      [-18, -2],
      [-2, -10],
      [14, -2],
    ],
    { strong: true, loose: false },
  )
  for (const x of [-18, 14]) blob(pencil, round(x, -2, 3, 5), 4)
  drawArm(pencil, [neck[0] + 5, -76], far, look.shirt)
  blob(
    pencil,
    limb(
      [
        [0, -42],
        [30, -43],
        [31, -8],
      ],
      [14, 11, 8],
    ),
    look.trousers,
    { edge: 0.8 },
  )
  drawShoe(pencil, 31)
  // Tronco
  blob(
    pencil,
    [
      [-11, -36],
      [neck[0] - 14, -66],
      [neck[0] - 8, -82],
      [neck[0] + 5, -83],
      [neck[0] + 11, -72],
      [12, -38],
    ],
    look.shirt,
    { edge: 0.9 },
  )
  blob(
    pencil,
    limb(
      [
        [-2, -40],
        [25, -41],
        [21, -8],
      ],
      [16, 13, 9],
    ),
    look.trousers,
    { edge: 0.9 },
  )
  drawShoe(pencil, 21, 1)
  // Assento e encosto por cima do corpo
  blob(
    pencil,
    [
      [-17, -34],
      [14, -33],
      [13, -27],
      [-16, -27],
    ],
    3,
    { edge: 0.8 },
  )
  blob(
    pencil,
    [
      [-24, -74],
      [-17, -75],
      [-12, -34],
      [-18, -32],
    ],
    3,
    { edge: 0.8, angle: 0.5 },
  )
  drawHead(pencil, neck, look, facing)
  drawArm(pencil, [neck[0] - 2, -75], near, look.shirt)
}

function drawStanding(pencil: Pencil, look: Look, { near, far, lean = 2, facing }: Pose) {
  const neck: Dot = [lean, -102]
  drawArm(pencil, [neck[0] + 5, -93], far, look.shirt)
  blob(
    pencil,
    limb(
      [
        [2, -54],
        [9, -30],
        [9, -7],
      ],
      [13, 11, 9],
    ),
    look.trousers,
    { edge: 0.8 },
  )
  drawShoe(pencil, 10)
  blob(
    pencil,
    limb(
      [
        [-3, -54],
        [-4, -30],
        [-9, -6],
      ],
      [15, 12, 9],
    ),
    look.trousers,
    { edge: 0.9 },
  )
  drawShoe(pencil, -9, 1)
  blob(
    pencil,
    [
      [-11, -50],
      [neck[0] - 13, -80],
      [neck[0] - 9, -99],
      [neck[0] + 5, -101],
      [neck[0] + 11, -88],
      [10, -51],
    ],
    look.shirt,
    { edge: 0.9 },
  )
  drawHead(pencil, neck, look, facing)
  drawArm(pencil, [neck[0] - 2, -92], near, look.shirt)
}

const person = (seed: number, draw: (pencil: Pencil) => void) => sketch(seed, draw, 1.7)

/** Quem fica à mesa: teclando, apontando a tela, conversando. A mão alcança o teclado em x 40. */
export const DESK_PEOPLE = ['type', 'point', 'talk', 'stand', 'think'] as const

export const peopleShapes: Record<string, Mark[]> = {
  type: person(121, (pencil) =>
    drawSitting(
      pencil,
      { shirt: 2, trousers: 1, hair: 'short' },
      { near: { elbow: [12, -55], hand: [38, -57] }, far: { elbow: [20, -57], hand: [44, -58] } },
    ),
  ),
  point: person(122, (pencil) =>
    drawSitting(
      pencil,
      { shirt: 0, trousers: 3, hair: 'long' },
      {
        near: { elbow: [24, -66], hand: [47, -84] },
        far: { elbow: [18, -56], hand: [40, -57] },
        lean: 7,
      },
    ),
  ),
  talk: person(123, (pencil) =>
    drawSitting(
      pencil,
      { shirt: 1, trousers: 3, hair: 'curly' },
      {
        near: { elbow: [-20, -60], hand: [-34, -78] },
        far: { elbow: [18, -56], hand: [38, -57] },
        lean: -1,
        facing: -1,
      },
    ),
  ),
  stand: person(124, (pencil) =>
    drawStanding(
      pencil,
      { shirt: 3, trousers: 0, hair: 'bun' },
      {
        near: { elbow: [20, -82], hand: [45, -90] },
        far: { elbow: [17, -70], hand: [36, -58] },
        lean: 5,
      },
    ),
  ),
  think: person(125, (pencil) =>
    drawSitting(
      pencil,
      { shirt: 0, trousers: 2, hair: 'short', beard: true },
      {
        near: { elbow: [20, -58], hand: [13, -84] },
        far: { elbow: [20, -57], hand: [42, -58] },
        lean: 3,
      },
    ),
  ),
  /** Tira papéis da pilha, com os dois braços. */
  reach: person(126, (pencil) =>
    drawStanding(
      pencil,
      { shirt: 2, trousers: 1, hair: 'curly' },
      {
        near: { elbow: [20, -86], hand: [42, -98] },
        far: { elbow: [22, -96], hand: [42, -110] },
        lean: 7,
      },
    ),
  ),
  /** Acompanha a máquina com a prancheta na mão. */
  'board-person': person(127, (pencil) => {
    drawStanding(
      pencil,
      { shirt: 0, trousers: 3, hair: 'short' },
      { near: { elbow: [2, -68], hand: [22, -72] }, far: { elbow: [16, -72], hand: [28, -78] } },
    )
    blob(
      pencil,
      [
        [18, -66],
        [26, -96],
        [36, -94],
        [29, -63],
      ],
      1,
      { edge: 0.9 },
    )
    blob(pencil, round(22, -72, 4, 6), 0, { edge: 0.7 })
  }),
}
