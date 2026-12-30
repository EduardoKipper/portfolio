import { limb } from '../../sections/linePeople'
import { blob } from '../../sections/lineStrokes'
import { sketch, type Dot, type Pencil } from '../../sections/story/pencil'
import type { HeroFigure } from '../types'
import { dots, lean, leg, stand } from './warrior'

/*
 * Arqueiro furtivo, destro e de lado para o alvo: o braço esquerdo, na frente, segura o arco pelo
 * meio; a mão direita puxa a corda até o queixo.
 */

const shift = (text: string, x: number, y = 0): Dot[] =>
  dots(text).map(([dx, dy]) => [x + dx, y + dy])

function drawLeg(pencil: Pencil, part: number, x: number) {
  if (part === 0) blob(pencil, limb(shift('0,-68 1,-50 0,-33', x), [16, 14, 10]), 1, { angle: 1.2 })
  if (part === 1) {
    // Bota de cano alto, com a dobra e as tiras
    blob(pencil, limb(shift('0,-39 0,-22 0,-6', x), [10, 11, 9]), 2, { angle: 1.3 })
    blob(pencil, shift('-7,-34 7,-35 7,-28 -7,-27', x), 0, { edge: 0.9 })
    pencil.line(shift('-5,-19 5,-21', x), { weight: 0.8, strong: true })
    pencil.line(shift('-5,-13 5,-15', x), { weight: 0.8, strong: true })
  }
  if (part === 2) blob(pencil, shift('-5,-10 5,-10 8,-6 16,-3 16,1 -6,1', x), 4)
}

/** Flecha deitada, com a corda no entalhe em (x, y) e a ponta para a direita. */
function drawArrow(pencil: Pencil, x: number, y: number) {
  pencil.line(shift('0,0 64,0', x, y), { weight: 0.9, strong: true, loose: false })
  blob(pencil, shift('62,-3 71,0 62,3', x, y), 4)
  blob(pencil, shift('3,-1 6,-4.5 14,-4 17,0 14,4 6,4.5 3,1', x, y), 3, { orange: true, edge: 0.5 })
}

const cape = sketch(
  401,
  (pencil) => {
    blob(
      pencil,
      dots('-10,-108 8,-106 4,-70 -6,-46 -13,-54 -20,-43 -26,-53 -37,-46 -29,-74 -22,-96'),
      3,
      {
        angle: 1.75,
      },
    )
    pencil.line(dots('-16,-98 -20,-74 -21,-50'), { weight: 0.8, strong: true })
  },
  1.5,
)

const quiver = sketch(
  402,
  (pencil) => {
    // Penas acima do ombro de trás
    for (const [x, y] of [
      [-36, -138],
      [-30, -142],
      [-25, -137],
    ]) {
      pencil.line(shift('0,0 9,22', x, y), { weight: 0.8, strong: true })
      blob(pencil, shift('-4,-3 0,-5 4,-3 7,9 4,11 0,8', x, y), 2, { orange: true, edge: 0.6 })
    }
    blob(pencil, dots('-34,-120 -20,-126 -1,-84 -13,-78'), 2, { angle: 0.4 })
    blob(pencil, dots('-36,-121 -20,-128 -17,-122 -33,-115'), 0, { edge: 0.9 })
  },
  1.5,
)

const skirt = sketch(
  414,
  (pencil) => {
    // Saia da túnica, cortada em pontas
    blob(pencil, dots('-11,-76 11,-76 18,-50 11,-54 6,-44 0,-52 -7,-43 -11,-52 -18,-47'), 1, {
      angle: 1.4,
    })
    pencil.plane(dots('-11,-75 -2,-75 -4,-49 -7,-44 -11,-52 -18,-47'), 3, { edge: 0, angle: 1.4 })
  },
  1.5,
)

const torso = sketch(
  403,
  (pencil) => {
    blob(pencil, dots('-15,-103 -6,-109 7,-109 16,-102 14,-88 10,-72 -11,-71 -15,-88'), 0, {
      edge: 1.1,
    })
    pencil.plane(dots('-15,-102 -6,-107 -7,-88 -5,-73 -11,-72 -15,-88'), 2, { edge: 0, angle: 1.1 })
    // Tira da aljava e cinto com a bolsa
    blob(pencil, dots('-11,-107 -6,-109 11,-77 7,-74'), 4)
    blob(pencil, dots('-12,-77 11,-78 11,-72 -12,-71'), 4)
    blob(pencil, dots('2,-79 8,-79 8,-71 2,-71'), 0, { edge: 0.7 })
    blob(pencil, dots('-12,-73 -4,-73 -3,-63 -8,-60 -13,-64'), 0, { edge: 0.9 })
    pencil.line(dots('-12,-68 -8,-66 -3,-68'), { weight: 0.7 })
  },
  1.5,
)

const head = sketch(
  404,
  (pencil) => {
    // Rosto na sombra: só o nariz, a boca e o queixo pegam a luz
    blob(pencil, dots('0,-126 12,-128 12.5,-124 17,-119.5 13.5,-117.5 14,-113 9,-108.5 0,-108'), 0)
    pencil.line(dots('9.5,-114.5 13.5,-115'), { weight: 0.7, strong: true, loose: false })
    blob(pencil, dots('3,-141 12,-140 17,-131 13,-122 0,-120 0,-130'), 4)
    // Capuz de ponta caída e o manto curto dos ombros
    blob(pencil, dots('1,-147 -11,-145 -20,-136 -31,-123 -20,-126 -20,-112 -4,-106 -4,-128'), 3, {
      angle: 0.95,
    })
    blob(pencil, dots('1,-147 11,-143 18,-131 11,-135 5,-128 3,-119 6,-106 -5,-105 -6,-126'), 0, {
      edge: 1.2,
    })
    pencil.line(dots('0,-139 -1,-126 1,-113'), { weight: 0.7 })
    blob(pencil, dots('-7,-111 6,-109 13,-107 20,-100 9,-95 1,-90 -8,-95 -21,-94 -19,-105'), 1, {
      angle: 0.7,
    })
    pencil.line(dots('3,-106 4,-99 1,-91'), { weight: 0.7 })
  },
  1.5,
)

function drawForearm(pencil: Pencil, x: number) {
  blob(pencil, limb(shift('0,-80 0,-68 0,-57', x), [10, 9.5, 7]), 2, { angle: 0.3 })
  pencil.line(shift('-4,-71 5,-72', x), { weight: 0.8, strong: true })
  pencil.line(shift('-4,-63 4,-64', x), { weight: 0.8, strong: true })
  blob(pencil, shift('-4,-58 4,-58 5,-52 2,-48 -3,-49 -5,-53', x), 0)
}
const sleeve = (seed: number, x: number) =>
  sketch(
    seed,
    (pencil) => {
      blob(pencil, limb(shift('0,-102 -1,-89 0,-76', x), [12, 12, 10]), 0, { edge: 1 })
      pencil.plane(shift('-6,-102 -1,-102 -1,-77 -5,-77', x), 2, { edge: 0, angle: 1.2 })
    },
    1.5,
  )
const arm = sleeve(405, -15)
const armFar = sleeve(406, 15)
const forearm = sketch(407, (pencil) => drawForearm(pencil, -15), 1.5)
const forearmFar = sketch(408, (pencil) => drawForearm(pencil, 15), 1.5)

/** Mão que segura o arco, com o braço pendurado; o arco fica em pé em volta dela. */
const GRIP: Dot = [15, -53]
const bow = sketch(
  409,
  (pencil) => {
    const upper = '-2,-7 2,-7 1,-26 -6,-44 -15,-56 -14,-62 -18,-55 -10,-43 -3,-26'
    const lower = dots(upper).map(([x, y]) => `${x},${-y}`)
    blob(pencil, shift(upper, ...GRIP), 3, { angle: 0.4, edge: 1 })
    blob(pencil, shift(lower.join(' '), ...GRIP), 3, { angle: 0.4, edge: 1 })
    blob(pencil, shift('-3,-8 3,-8 3,8 -3,8', ...GRIP), 4)
  },
  1.5,
)
const string = sketch(
  410,
  (pencil) =>
    pencil.line(shift('-16,-57 -16,57', ...GRIP), { weight: 0.6, strong: true, loose: false }),
  1.5,
)
/** Corda em V: a mão que puxa fica 46 atrás do cabo, na altura dele. */
const stringDrawn = sketch(
  411,
  (pencil) => {
    pencil.line(shift('-16,-57 -46,0 -16,57', ...GRIP), { weight: 0.6, strong: true, loose: false })
    drawArrow(pencil, GRIP[0] - 46, GRIP[1])
  },
  1.5,
)
/** Dedos por cima do cabo. */
const fingers = sketch(
  412,
  (pencil) => {
    blob(pencil, shift('-4,-4 4,-5 5,3 -3,4', ...GRIP), 0, { edge: 0.9 })
    pencil.line(shift('-3,-1 4,-2', ...GRIP), { weight: 0.6 })
  },
  1.5,
)

/** Braço que puxa: cotovelo alto, atrás do ombro, e a mão no queixo. */
const armDrawn = sketch(
  413,
  (pencil) => {
    blob(pencil, limb(dots('-13,-95 -27,-103 -39,-113'), [14, 14, 11]), 1, { angle: 0.6 })
    blob(pencil, dots('-45,-117 -39,-124 -16,-119 7,-113 7,-106 -14,-108 -37,-110'), 0, { edge: 1 })
    pencil.plane(dots('-42,-112 -16,-112 7,-108 7,-106 -16,-108 -38,-110'), 2, {
      edge: 0,
      angle: 0.2,
    })
    for (const x of [-14, -6, 1])
      pencil.line(shift('0,-117 1,-107', x), { weight: 0.8, strong: true })
    blob(pencil, dots('6,-114 13,-114 18,-110 17,-105 9,-104 5,-107'), 0)
    pencil.line(dots('12,-109 18,-108.5'), { weight: 0.7 })
  },
  1.5,
)

const legs = (['leg-back', 'leg-front'] as const).map((name, index) =>
  leg(name, (pencil, part) => drawLeg(pencil, part, index ? 7 : -7), 420 + index * 4),
)

export const archer: HeroFigure = {
  parts: [
    {
      name: 'body',
      marks: [],
      pivot: [0, -64],
      parts: [
        {
          name: 'back',
          marks: [],
          pivot: [0, -72],
          parts: [
            { name: 'cape', marks: cape, pivot: [-4, -106] },
            { name: 'quiver', marks: quiver, pivot: [-12, -100] },
          ],
        },
        ...legs,
        { name: 'skirt', marks: skirt, pivot: [0, -74] },
        {
          name: 'torso',
          marks: torso,
          pivot: [0, -72],
          parts: [
            {
              name: 'arm-far',
              marks: armFar,
              pivot: [15, -101],
              behind: [
                {
                  name: 'forearm-far',
                  marks: forearmFar,
                  pivot: [15, -78],
                  parts: [
                    {
                      name: 'bow',
                      marks: bow,
                      pivot: GRIP,
                      parts: [
                        { name: 'string', marks: string, pivot: GRIP },
                        { name: 'string-drawn', marks: stringDrawn, pivot: GRIP, hidden: true },
                        { name: 'fingers', marks: fingers, pivot: GRIP },
                      ],
                    },
                  ],
                },
              ],
            },
            { name: 'head', marks: head, pivot: [1, -108] },
            {
              name: 'arm',
              marks: arm,
              pivot: [-15, -101],
              behind: [{ name: 'forearm', marks: forearm, pivot: [-15, -78] }],
            },
            { name: 'arm-drawn', marks: armDrawn, pivot: [-13, -100], hidden: true },
          ],
        },
      ],
    },
  ],
  poses: {
    idle: {
      ...stand([0, 2], [-13, 12]),
      'arm-far': { turn: -24 },
      'forearm-far': { turn: -46 },
      bow: { turn: 74 },
      arm: { turn: 12 },
      forearm: { turn: -30 },
    },
    ready: {
      ...stand([-10, 30], [-30, 22]),
      ...lean(26),
      cape: { turn: -10 },
      head: { turn: -18 },
      'arm-far': { turn: -62 },
      'forearm-far': { turn: -40 },
      bow: { turn: 134 },
      arm: { turn: -20 },
      forearm: { turn: -70 },
    },
    attack: {
      ...stand([-2, 6], [-24, 24]),
      ...lean(-15),
      cape: { turn: 14 },
      'arm-far': { turn: -100 },
      bow: { turn: 100 },
      string: { show: false },
      'string-drawn': { show: true },
      arm: { show: false },
      'arm-drawn': { show: true },
    },
    block: {
      ...stand([-16, 22], [-34, 12]),
      ...lean(-10),
      cape: { turn: 10 },
      head: { turn: 24 },
      'arm-far': { turn: -118 },
      'forearm-far': { turn: -50 },
      bow: { turn: 130 },
      arm: { turn: -70 },
      forearm: { turn: -80 },
    },
    hurt: {
      ...stand([-16, 8], [-34, 18]),
      ...lean(-28),
      cape: { turn: -12 },
      skirt: { turn: -10 },
      head: { turn: -14 },
      'arm-far': { turn: -70 },
      'forearm-far': { turn: -20 },
      bow: { turn: 60 },
      arm: { turn: 80 },
      forearm: { turn: -30 },
    },
    down: {
      ...stand([-14, 54], [20, 38], -8),
      ...lean(20),
      cape: { turn: 6, scale: [1.1, 0.85] },
      skirt: { turn: -58, scale: [1, 0.85] },
      head: { turn: 22 },
      'arm-far': { turn: -58 },
      'forearm-far': { turn: 0 },
      bow: { turn: 124 },
      arm: { turn: 30 },
      forearm: { turn: -20 },
    },
    cheer: {
      ...stand([0, 1], [-17, 16]),
      ...lean(-6),
      cape: { turn: 8 },
      head: { turn: -12 },
      'arm-far': { turn: -160 },
      'forearm-far': { turn: -10 },
      bow: { turn: 236 },
      arm: { turn: 60 },
      forearm: { turn: 90 },
    },
  },
  hand: [70, -122],
}
