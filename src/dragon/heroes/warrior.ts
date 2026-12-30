import { limb } from '../../sections/linePeople'
import { blob, round } from '../../sections/lineStrokes'
import { sketch, type Dot, type Pencil } from '../../sections/story/pencil'
import type { HeroFigure, Part, Turn } from '../types'

/* Soldado imperial, de três quartos: o lado do escudo vai na frente, e a espada, na mão de trás. */

/** Pontos escritos corridos: "x,y x,y". */
export const dots = (text: string): Dot[] =>
  text.split(' ').map((pair) => pair.split(',').map(Number) as unknown as Dot)

const BONE = 28
const ANKLE = -8
const HIPS: Record<string, number> = { 'leg-back': -7, 'leg-front': 7 }

/** Coxa, canela e pé pendurados na vertical; `stand` dobra o joelho para o pé tocar o chão. */
export function leg(
  name: string,
  draw: (pencil: Pencil, part: number) => void,
  seed: number,
): Part {
  const x = HIPS[name]
  const piece = (part: number) => sketch(seed + part, (pencil) => draw(pencil, part), 1.5)
  return {
    name,
    marks: piece(0),
    pivot: [x, -64],
    behind: [
      {
        name: `${name}-shin`,
        marks: piece(1),
        pivot: [x, -64 + BONE],
        behind: [{ name: `${name}-foot`, marks: piece(2), pivot: [x, ANKLE] }],
      },
    ],
  }
}

/** Quadril deslocado e pés no chão: o joelho dobra sozinho, para a frente. */
export function stand(hip: Dot, feet: [number, number], heel = 0): Record<string, Turn> {
  const turns: Record<string, Turn> = { body: { move: hip } }
  Object.entries(HIPS).forEach(([name, x], index) => {
    const [dx, dy] = [feet[index] - x - hip[0], ANKLE + 64 - hip[1]]
    const reach = Math.min(Math.hypot(dx, dy), BONE * 2 - 0.1)
    const aim = (Math.atan2(-dx, dy) * 180) / Math.PI
    const bend = (Math.acos(reach / 2 / BONE) * 180) / Math.PI
    turns[name] = { turn: aim - bend }
    turns[`${name}-shin`] = { turn: bend * 2 }
    turns[`${name}-foot`] = { turn: heel - aim - bend }
  })
  return turns
}

/** O tronco e o que pende das costas giram juntos. */
export const lean = (turn: number): Record<string, Turn> => ({ torso: { turn }, back: { turn } })

function drawLeg(pencil: Pencil, part: number, x: number) {
  const at = (text: string): Dot[] => dots(text).map(([dx, dy]) => [x + dx, dy])
  if (part === 0) blob(pencil, limb(at('0,-68 1,-50 0,-33'), [17, 15, 11]), 1, { angle: 1.2 })
  if (part === 1) {
    // Greva: canela larga em cima, joelheira e o friso do meio
    blob(pencil, at('-6,-39 6,-40 7,-28 5,-7 -5,-7 -8,-26'), 0, { edge: 0.9 })
    pencil.plane(at('-6,-38 -1,-38 -1,-8 -5,-8 -8,-26'), 2, { edge: 0, angle: 1.3 })
    pencil.line(at('2,-32 3,-20 2,-9'), { weight: 0.6 })
    blob(pencil, at('-6,-41 2,-44 8,-39 5,-32 -5,-33'), 0)
  }
  if (part === 2) blob(pencil, at('-6,-10 5,-10 8,-6 15,-3 16,1 -7,1'), 4)
}

const cape = sketch(
  301,
  (pencil) => {
    blob(pencil, dots('-14,-106 8,-106 6,-60 -8,-34 -17,-38 -25,-33 -34,-39 -28,-70 -23,-92'), 2, {
      angle: 1.7,
    })
    pencil.line(dots('-17,-98 -21,-70 -25,-38'), { weight: 0.7 })
    pencil.line(dots('-11,-92 -13,-66 -17,-42'), { weight: 0.7 })
  },
  1.5,
)

const skirt = sketch(
  302,
  (pencil) => {
    // Tiras de couro: as de trás mais escuras, cada uma com a ponta e o rebite
    for (const [x, tone] of [
      [-13, 3],
      [12, 2],
      [-6.5, 2],
      [6, 0],
      [-0.5, 1],
    ] as const) {
      const foot = x * 1.45
      blob(
        pencil,
        [
          [x - 4, -76],
          [x + 4, -76],
          [foot + 4.6, -48],
          [foot, -44],
          [foot - 4.6, -48],
        ],
        tone,
        { angle: 1.4 },
      )
      pencil.line(round(foot, -50, 1, 4), { weight: 0.7, strong: true })
    }
  },
  1.5,
)

const torso = sketch(
  303,
  (pencil) => {
    blob(pencil, dots('-17,-103 -7,-110 8,-110 17,-103 16,-88 12,-72 -12,-71 -17,-88'), 0, {
      edge: 1.1,
    })
    pencil.plane(dots('-17,-102 -8,-107 -7,-88 -5,-73 -12,-72 -17,-88'), 2, { edge: 0, angle: 1.1 })
    // Peito e barriga batidos na couraça
    pencil.line(dots('-12,-91 -4,-87 3,-90 9,-87 15,-91'), { weight: 0.8 })
    pencil.line(dots('3,-104 3,-90 2,-78'), { weight: 0.7 })
    pencil.line(dots('-5,-81 2,-79 10,-82'), { weight: 0.6 })
    blob(pencil, dots('-13,-77 13,-78 13,-71 -13,-70'), 4)
    blob(pencil, dots('-1,-79 6,-79 6,-70 -1,-70'), 0, { edge: 0.7 })
    // Lenço no pescoço
    blob(pencil, dots('-9,-108 -3,-114 8,-113 11,-107 3,-103'), 3, { angle: 0.4 })
  },
  1.5,
)

const head = sketch(
  304,
  (pencil) => {
    blob(pencil, dots('-4,-107 -5,-120 7,-120 7,-107'), 1, { edge: 0.7 })
    // Rosto: testa, nariz, boca e queixo
    blob(pencil, dots('-3,-128 11,-131 12,-126 16,-121.5 12.5,-119.5 12.5,-114 7,-110.5 0,-113'), 0)
    pencil.line(dots('8.5,-126.5 8.8,-123'), { weight: 1.1, strong: true, loose: false })
    pencil.line(dots('6,-128.5 11,-128'), { weight: 0.9, strong: true, loose: false })
    pencil.line(dots('9,-116.5 12,-117'), { weight: 0.6, loose: false })
    // Crista curta, de trás para a frente
    blob(pencil, dots('10,-140 8,-149 -2,-153 -12,-148 -17,-137 -13,-133 -7,-141 2,-144'), 3, {
      orange: true,
      angle: 1.2,
    })
    // Elmo, com a aba, o protetor de nuca e o de bochecha
    blob(
      pencil,
      dots('13,-130 11,-139 3,-144 -6,-142 -12,-134 -12,-123 -17,-114 -8,-114 -4,-128'),
      1,
    )
    pencil.plane(dots('-6,-142 -12,-134 -12,-123 -17,-114 -9,-114 -5,-128 -3,-138'), 3, {
      edge: 0,
      angle: 1,
    })
    blob(pencil, dots('-6,-131 14,-133 16,-129 -6,-126'), 0, { edge: 0.9 })
    blob(pencil, dots('-5,-127 4,-127 4,-120 8,-114 5,-109 -2,-114'), 0, { edge: 0.9 })
    pencil.line(dots('-1,-124 1,-117 4,-112'), { weight: 0.6 })
  },
  1.5,
)

/** Ombreira de lâminas, sobre o alto do braço. */
function pauldron(pencil: Pencil, x: number) {
  const at = (text: string): Dot[] => dots(text).map(([dx, dy]) => [x + dx, dy])
  blob(pencil, at('-8,-93 7,-93 7,-86 -7,-85'), 1)
  blob(pencil, at('-9,-99 8,-99 8,-91 -9,-91'), 0)
  blob(pencil, at('-8,-104 0,-110 8,-105 9,-97 -10,-97'), 0, { edge: 1 })
  pencil.plane(at('-8,-104 -3,-107 -4,-86 -7,-86 -10,-97'), 2, { edge: 0, angle: 1.2 })
}

const upperArm = sketch(
  305,
  (pencil) => {
    blob(pencil, limb(dots('-17,-101 -18,-88 -17,-76'), [12, 12, 10]), 1)
    pauldron(pencil, -17)
  },
  1.5,
)
const forearm = sketch(
  306,
  (pencil) => {
    blob(pencil, limb(dots('-17,-80 -17,-68 -17,-56'), [11, 11, 8]), 2, { angle: 0.3 })
    pencil.line(dots('-22,-73 -12,-74'), { weight: 0.8, strong: true })
    pencil.line(dots('-21,-62 -13,-63'), { weight: 0.8, strong: true })
    blob(pencil, dots('-21,-57 -13,-57 -12,-51 -15,-47 -20,-48 -22,-52'), 0)
  },
  1.5,
)
const sword = sketch(
  307,
  (pencil) => {
    // Gládio: pomo, guarda e lâmina larga com a nervura
    blob(pencil, round(-17, -61, 3.2, 6), 4)
    blob(pencil, dots('-20,-47 -14,-47 -13,-12 -17,-3 -21,-12'), 0, { edge: 1 })
    pencil.plane(dots('-20,-46 -17,-46 -17,-5 -21,-12'), 2, { edge: 0.5, angle: 1.3 })
    blob(pencil, dots('-25,-49 -9,-49 -9,-45 -25,-45'), 4)
  },
  1.5,
)
const shieldArm = sketch(
  308,
  (pencil) => {
    blob(pencil, limb(dots('16,-101 20,-88 23,-78 38,-76'), [12, 12, 11, 9]), 1)
    pauldron(pencil, 17)
  },
  1.5,
)
const shield = sketch(
  309,
  (pencil) => {
    // Espessura do lado de dentro, face com aro, nervura e umbo
    blob(pencil, dots('21,-105 34,-114 38,-112 26,-50 34,-36 30,-36 20,-54 17,-80'), 3)
    blob(pencil, dots('24,-105 37,-114 51,-107 56,-82 51,-55 36,-35 24,-54 20,-80'), 0, {
      edge: 1.3,
    })
    pencil.line(dots('27,-102 37,-109 48,-104 52,-82 48,-57 36,-41 27,-56 24,-80 27,-102'), {
      weight: 0.7,
    })
    pencil.plane(dots('27,-101 36,-108 36,-42 27,-56 24,-80'), 2, { edge: 0, angle: 1 })
    pencil.line(dots('37,-109 38,-90'), { weight: 1 })
    pencil.line(dots('38,-68 36,-42'), { weight: 1 })
    pencil.line(dots('25,-80 30,-80'), { weight: 1 })
    pencil.line(dots('45,-80 52,-81'), { weight: 1 })
    blob(pencil, round(38, -79, 8, 8), 1)
    blob(pencil, round(39, -80, 3.6, 6), 0)
  },
  1.5,
)

const SHOULDER: Dot = [-17, -101]
const legs = (['leg-back', 'leg-front'] as const).map((name, index) =>
  leg(name, (pencil, part) => drawLeg(pencil, part, HIPS[name]), 310 + index * 4),
)

export const warrior: HeroFigure = {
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
          parts: [{ name: 'cape', marks: cape, pivot: [-4, -106] }],
        },
        ...legs,
        { name: 'skirt', marks: skirt, pivot: [0, -74] },
        {
          name: 'torso',
          marks: torso,
          pivot: [0, -72],
          parts: [
            { name: 'head', marks: head, pivot: [1, -110] },
            {
              name: 'arm-far',
              marks: shieldArm,
              pivot: [17, -101],
              parts: [{ name: 'shield', marks: shield, pivot: [38, -78] }],
            },
            {
              name: 'arm',
              marks: upperArm,
              pivot: SHOULDER,
              behind: [
                {
                  name: 'forearm',
                  marks: forearm,
                  pivot: [-17, -78],
                  behind: [{ name: 'sword', marks: sword, pivot: [-17, -53] }],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  poses: {
    idle: {
      ...stand([0, 2], [-15, 13]),
      arm: { turn: 14 },
      forearm: { turn: -36 },
      sword: { turn: -46 },
    },
    ready: {
      ...stand([-9, 12], [-27, 24]),
      ...lean(-4),
      cape: { turn: 6 },
      arm: { turn: 62 },
      forearm: { turn: -128 },
      sword: { turn: -28 },
      'arm-far': { turn: -16 },
      shield: { turn: 16 },
    },
    attack: {
      ...stand([20, 15], [-30, 46]),
      ...lean(20),
      cape: { turn: 26 },
      skirt: { turn: 8 },
      head: { turn: -18 },
      arm: { turn: -122 },
      forearm: { turn: -6 },
      sword: { turn: 4 },
      'arm-far': { turn: 60 },
      shield: { turn: -20 },
    },
    block: {
      ...stand([-6, 20], [-26, 18]),
      ...lean(10),
      cape: { turn: -4 },
      head: { turn: 8, move: [-1, 3] },
      arm: { turn: 40 },
      forearm: { turn: -60 },
      sword: { turn: -30 },
      'arm-far': { turn: -34, move: [-14, 4] },
      shield: { turn: 24, move: [-17, -8], scale: [1.2, 1.16] },
    },
    hurt: {
      ...stand([-16, 8], [-34, 18]),
      ...lean(-24),
      cape: { turn: -14 },
      skirt: { turn: -8 },
      head: { turn: -14 },
      arm: { turn: 70 },
      forearm: { turn: -30 },
      sword: { turn: -30 },
      'arm-far': { turn: -50 },
      shield: { turn: 30 },
    },
    down: {
      ...stand([-14, 54], [20, 38], -8),
      ...lean(18),
      cape: { turn: 4, scale: [1.1, 0.75] },
      skirt: { turn: -58, scale: [1, 0.8] },
      head: { turn: 26 },
      arm: { turn: 26 },
      forearm: { turn: -20 },
      sword: { turn: 60 },
      'arm-far': { turn: 14, move: [2, 2] },
      shield: { turn: 34, move: [10, -18] },
    },
    cheer: {
      ...stand([0, 1], [-18, 17]),
      ...lean(-6),
      cape: { turn: 8 },
      head: { turn: -10 },
      arm: { turn: -188 },
      forearm: { turn: 10 },
      sword: { turn: 6 },
      'arm-far': { turn: -40 },
      shield: { turn: 30 },
    },
  },
  hand: [108, -115],
}
