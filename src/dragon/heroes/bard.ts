import { limb } from '../../sections/linePeople'
import { blob, round } from '../../sections/lineStrokes'
import { sketch, type Dot, type Pencil } from '../../sections/story/pencil'
import type { HeroFigure, Turn } from '../types'

/*
 * O bardo: gibão de mangas bufantes, calça justa, botas, capa curta, chapéu de pena e alaúde.
 * Destro: a mão esquerda, do lado de lá, vai no braço do alaúde, e a direita toca as cordas.
 */

/** Pontos escritos como no atributo `points` do SVG; `at` e `size` põem a peça no lugar. */
const dots = (text: string, at: Dot = [0, 0], size = 1): Dot[] =>
  text.split(' ').map((pair) => {
    const [x, y] = pair.split(',').map(Number)
    return [at[0] + x * size, at[1] + y * size]
  })

const draw = (seed: number, strokes: (pencil: Pencil) => void) => sketch(seed, strokes, 1.5)

const HIP: Dot = [0, -64]
const NECK: Dot = [3, -114]
const NEAR: Dot = [-5, -105]
const FAR: Dot = [9, -105]
/** Do ombro ao cotovelo e do cotovelo à mão. */
const UPPER = 22
const FORE = 27
/** Rosácea do alaúde, no meio do corpo dele. */
const LUTE: Dot = [12, -80]
/** Onde cada mão pega, medido da rosácea e com o braço do alaúde na horizontal. */
const FRET: Dot = [35, 0]
const STRUM: Dot = [-4, 1]

const cape = draw(241, (pencil) => {
  blob(
    pencil,
    dots('2,-114 -14,-112 -24,-92 -33,-62 -38,-46 -27,-50 -20,-43 -12,-50 -4,-46 4,-80'),
    3,
    {
      angle: 1.9,
      edge: 0.95,
    },
  )
  pencil.line(dots('-12,-106 -20,-80 -26,-52'), { weight: 0.7 })
})

const thigh = (seed: number, [x, y]: Dot, shade: 0 | 2) =>
  draw(seed, (pencil) => {
    blob(pencil, limb(dots('0,-3 2,14 1,33', [x, y]), [17, 14, 10]), shade, {
      angle: 1.3,
      edge: 0.9,
    })
    pencil.line(dots('-3,4 -1,18 -2,29', [x, y]), { weight: 0.6 })
  })

/** Da dobra do joelho para baixo: a bota, com o cano virado. */
const shin = (seed: number, [x, y]: Dot, shade: 0 | 2) =>
  draw(seed, (pencil) => {
    blob(pencil, limb(dots('1,-3 -1,12', [x, y]), [10, 10]), shade, { angle: 1.3, edge: 0.8 })
    blob(pencil, dots('-6,8 5,8 5,20 8,24 17,27 18,31 -6,31 -5,22', [x, y]), 3, {
      angle: 1.2,
      edge: 0.9,
    })
    blob(pencil, dots('-8,4 7,4 8,12 1,14 -8,12', [x, y]), 0, { edge: 0.85 })
    pencil.line(dots('-6,31.5 18,31.5', [x, y]), { weight: 1.2, strong: true, loose: false })
  })

const HIP_NEAR: Dot = [-3, -64]
const HIP_FAR: Dot = [5, -64]
const kneeOf = ([x, y]: Dot): Dot => [x + 1, y + 33]

const torso = draw(246, (pencil) => {
  // Gibão: peito estufado, cintura fina e a barra aberta em gomos
  blob(pencil, dots('-12,-66 -15,-84 -13,-103 -5,-114 8,-114 16,-103 17,-88 10,-66'), 0, {
    edge: 1,
  })
  pencil.plane(dots('-12,-66 -15,-84 -13,-103 -5,-114 -5,-90 -5,-66'), 2, { angle: 1.3, edge: 0 })
  blob(pencil, dots('-12,-70 11,-70 17,-52 10,-49 5,-53 -1,-48 -8,-52 -15,-48 -19,-53'), 2, {
    angle: 1.5,
    edge: 0.95,
  })
  for (const x of [-7, 1, 8]) pencil.line(dots(`${x * 0.8},-67 ${x * 1.2},-54`), { weight: 0.6 })
  blob(pencil, dots('-13,-73 11,-73 11,-68 -13,-68'), 4)
  // Botões
  for (const y of [-104, -96, -88, -80]) blob(pencil, round(9, y, 1.3, 5), 4)
  // Gola franzida
  blob(
    pencil,
    dots('-7,-111 -9,-117 -3,-115 0,-119 4,-115 9,-118 11,-113 8,-109 2,-111 -3,-108'),
    0,
    {
      edge: 0.8,
    },
  )
})

const head = draw(247, (pencil) => {
  const at = (text: string) => dots(text, NECK, 1.14)
  blob(pencil, at('-4,3 -4,-8 4,-7 5,3'), 1, { edge: 0.7 })
  // Cabelo até a nuca, em mechas
  blob(pencil, at('0,-27 -9,-24 -13,-14 -15,-3 -10,-5 -8,1 -4,-3 0,-10 4,-20'), 3, {
    angle: 1.2,
    edge: 0.9,
  })
  blob(pencil, at('-3,-20 3,-25 10,-22 10,-15 14,-11 10,-9 9,-4 4,-1 -2,-7'), 0, { edge: 0.9 })
  blob(pencil, at('-3,-10 1,-12 2,-20 -2,-24 -8,-18 -7,-8'), 3, { angle: 1.2, edge: 0.6 })
  // Olho, sobrancelha, bigode fino e cavanhaque
  pencil.line(at('7,-16.5 7.3,-13.5'), { weight: 1, strong: true, loose: false })
  pencil.line(at('5,-18.5 9.5,-19'), { weight: 0.7, strong: true, loose: false })
  pencil.line(at('11,-8.5 7.5,-7.8 5,-9.2'), { weight: 0.7, strong: true, loose: false })
  blob(pencil, at('5,-3 9,-4 8,1.5'), 4)
})

const drawHat = (pencil: Pencil, at: (text: string) => Dot[]) => {
  // Pena, copa, fita e aba larga, mais alta atrás
  blob(
    pencil,
    at('-4,-28 -12,-40 -24,-47 -37,-46 -31,-42 -34,-38 -26,-37 -27,-33 -18,-32 -10,-26'),
    1,
    {
      orange: true,
      edge: 0.8,
    },
  )
  pencil.line(at('-5,-27 -15,-38 -30,-44'), { orange: true, weight: 0.7 })
  blob(pencil, at('-10,-23 -10,-33 -3,-38 6,-36 11,-30 11,-22'), 2, { angle: 0.5, edge: 0.95 })
  blob(pencil, at('-10,-27 11,-26 11,-22 -10,-22'), 4)
  blob(pencil, at('-24,-27 -12,-24 2,-22 14,-23 25,-20 14,-17 0,-17 -14,-19'), 0, { edge: 1 })
}
const hat = draw(248, (pencil) => drawHat(pencil, (text) => dots(text, NECK, 1.14)))

/** Manga bufante, com os cortes que mostram o forro. */
const puff = (seed: number, [x, y]: Dot, shade: 0 | 2) =>
  draw(seed, (pencil) => {
    blob(
      pencil,
      dots('-9,-3 -4,-11 6,-13 17,-10 24,-4 24,4 17,10 6,12 -4,10 -9,5', [x, y]),
      shade,
      {
        angle: 0.6,
        edge: 0.95,
      },
    )
    for (const bend of [-6, 0, 6])
      pencil.line(dots(`-3,${bend} 8,${bend * 1.35} 21,${bend * 0.5}`, [x, y]), { weight: 0.65 })
  })

const foreArm = (seed: number, [x, y]: Dot, shade: 0 | 2) =>
  draw(seed, (pencil) => {
    blob(pencil, limb(dots('-3,0 10,0 20,0', [x, y]), [10, 9, 7]), shade, { angle: 0.6, edge: 0.9 })
    blob(pencil, dots('17,-6 21,-5 21,5 17,6', [x, y]), 0, { edge: 0.8 })
    // Mão, com dois dedos que passam e o polegar
    blob(pencil, dots('21,-3 26,-5 30,-3 31,1 28,4 21,3', [x, y]), 0, { edge: 0.8 })
    blob(pencil, limb(dots('28,-2 33,-1 36,2', [x, y]), [3.2, 3, 2.4]), 0, { edge: 0.6 })
    blob(pencil, limb(dots('27,2 31,4 33,7', [x, y]), [3.2, 3, 2.4]), 0, { edge: 0.6 })
  })

const elbowOf = ([x, y]: Dot): Dot => [x + UPPER, y]

const lute = draw(253, (pencil) => {
  const at = (text: string) => dots(text, LUTE)
  // Cravelhal, dobrado para trás quase em ângulo reto, com as cravelhas
  for (const y of [-6, -10, -14])
    pencil.line(at(`39,${y + 1} 51,${y - 1}`), { weight: 0.9, strong: true, loose: false })
  blob(pencil, at('43,2 49,1 47,-18 41,-17'), 3, { edge: 0.9 })
  // Corpo em gota: a barriga de gomos aparece por baixo do tampo
  blob(pencil, at('20,3 10,13 -4,20 -18,19 -28,10 -30,0 -24,-4 14,0'), 3, {
    angle: 0.3,
    edge: 0.95,
  })
  blob(pencil, at('20,-3 9,-11 -4,-16 -17,-15 -26,-7 -27,2 -21,11 -9,14 5,11 20,3'), 0, { edge: 1 })
  blob(pencil, at('15,-3 46,-2.4 46,2.4 15,3'), 2, { angle: 1.4, edge: 0.85 })
  for (const x of [22, 27, 32, 38])
    pencil.line(at(`${x},-3 ${x},3`), { weight: 0.5, strong: true, loose: false })
  // Rosácea, cavalete e cordas
  blob(pencil, round(LUTE[0] + 2, LUTE[1], 5.5, 9), 3, { angle: 0.8, edge: 0.8 })
  blob(pencil, at('-19,-6 -16,-6 -16,6 -19,6'), 4)
  for (const y of [-1.8, 0, 1.8])
    pencil.line(at(`-17,${y * 1.8} 45,${y}`), { weight: 0.35, strong: true, loose: false })
})

/** Dedos por cima do braço do alaúde. */
const grip = draw(254, (pencil) => {
  for (const x of [31, 35, 39])
    blob(pencil, limb(dots(`${x},5 ${x + 0.6},0 ${x},-4`, LUTE), [3.8, 3.8, 3]), 0, { edge: 0.6 })
})

/** Chapéu na mão, para a reverência. */
const heldHat = draw(255, (pencil) =>
  drawHat(pencil, (text) => dots(text, [elbowOf(NEAR)[0] + 38, NEAR[1] + 24])),
)

const degrees = (radians: number) => (radians * 180) / Math.PI

/** Giros do ombro e do cotovelo que levam a mão até o ponto, com o cotovelo para baixo. */
function reach([x, y]: Dot, [tx, ty]: Dot): [Turn, Turn] {
  const far = Math.min(Math.hypot(tx - x, ty - y), UPPER + FORE - 0.5)
  const open = Math.acos((UPPER ** 2 + far ** 2 - FORE ** 2) / (2 * UPPER * far))
  const shoulder = Math.atan2(ty - y, tx - x) + open
  const fore = Math.atan2(ty - y - Math.sin(shoulder) * UPPER, tx - x - Math.cos(shoulder) * UPPER)
  return [{ turn: degrees(shoulder) }, { turn: degrees(fore - shoulder) }]
}

/** Alaúde num lugar e numa inclinação, com as mãos indo junto; `near` tira a direita das cordas. */
function hold(move: Dot, turn: number, near?: Dot): Record<string, Turn> {
  const angle = (turn * Math.PI) / 180
  const on = ([x, y]: Dot): Dot => [
    LUTE[0] + move[0] + x * Math.cos(angle) - y * Math.sin(angle),
    LUTE[1] + move[1] + x * Math.sin(angle) + y * Math.cos(angle),
  ]
  const [armFar, foreFar] = reach(FAR, on(FRET))
  const [arm, fore] = reach(NEAR, near ?? on(STRUM))
  return { lute: { move, turn }, 'arm-far': armFar, 'forearm-far': foreFar, arm, forearm: fore }
}

export const bard: HeroFigure = {
  parts: [
    {
      name: 'body',
      marks: [],
      pivot: [0, 0],
      parts: [
        {
          name: 'leg-far',
          marks: thigh(242, HIP_FAR, 2),
          pivot: HIP_FAR,
          behind: [
            { name: 'shin-far', marks: shin(243, kneeOf(HIP_FAR), 2), pivot: kneeOf(HIP_FAR) },
          ],
        },
        {
          name: 'leg',
          marks: thigh(244, HIP_NEAR, 0),
          pivot: HIP_NEAR,
          behind: [
            { name: 'shin', marks: shin(245, kneeOf(HIP_NEAR), 0), pivot: kneeOf(HIP_NEAR) },
          ],
        },
        {
          name: 'torso',
          marks: torso,
          pivot: HIP,
          behind: [
            { name: 'cape', marks: cape, pivot: [-4, -110] },
            {
              name: 'arm-far',
              marks: puff(249, FAR, 2),
              pivot: FAR,
              behind: [
                { name: 'forearm-far', marks: foreArm(250, elbowOf(FAR), 2), pivot: elbowOf(FAR) },
              ],
            },
          ],
          parts: [
            {
              name: 'head',
              marks: head,
              pivot: NECK,
              parts: [{ name: 'hat', marks: hat, pivot: NECK }],
            },
            { name: 'lute', marks: [...lute, ...grip], pivot: LUTE },
            {
              name: 'arm',
              marks: puff(251, NEAR, 0),
              pivot: NEAR,
              behind: [
                {
                  name: 'forearm',
                  marks: foreArm(252, elbowOf(NEAR), 0),
                  pivot: elbowOf(NEAR),
                  behind: [
                    {
                      name: 'held-hat',
                      marks: heldHat,
                      pivot: [elbowOf(NEAR)[0] + 28, NEAR[1]],
                      hidden: true,
                    },
                  ],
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
      ...hold([0, 2], -24),
      leg: { turn: 5 },
      shin: { turn: -4 },
      'leg-far': { turn: -8 },
      'shin-far': { turn: 5 },
    },
    // Dedo na boca: silêncio, que vai começar
    ready: {
      ...hold([-2, 6], -38, [19, -114]),
      body: { move: [-5, -1] },
      torso: { turn: -7 },
      head: { turn: 9 },
      leg: { turn: 11 },
      shin: { turn: -3 },
      'leg-far': { turn: -21 },
      'shin-far': { turn: 18 },
    },
    // Toca com o corpo inteiro, o alaúde erguido para o dragão
    attack: {
      ...hold([8, -14], -48),
      body: { move: [6, 2] },
      torso: { turn: -9 },
      head: { turn: -10 },
      cape: { turn: 16 },
      leg: { turn: 32 },
      shin: { turn: -2 },
      'leg-far': { turn: -27 },
      'shin-far': { turn: 26 },
    },
    // De costas para o dragão, com o alaúde abraçado
    block: {
      ...hold([0, 10], -52, [20, -76]),
      body: { move: [4, 4], scale: [-1, 1] },
      torso: { turn: 24 },
      head: { turn: 6 },
      cape: { turn: 4 },
      leg: { turn: -28 },
      shin: { turn: 33 },
      'leg-far': { turn: -42 },
      'shin-far': { turn: 40 },
    },
    hurt: {
      ...hold([4, 4], 8, [-18, -136]),
      body: { move: [-6, 2], turn: -9 },
      torso: { turn: -13 },
      head: { turn: -8 },
      hat: { turn: -10, move: [-3, -5] },
      cape: { turn: -14 },
      leg: { turn: 8 },
      shin: { turn: 16 },
      'leg-far': { turn: -42 },
      'shin-far': { turn: 8 },
    },
    // Sentado no chão, com o alaúde no colo
    down: {
      ...hold([4, 8], -34, [-16, -62]),
      body: { move: [-14, 55] },
      torso: { turn: 12 },
      head: { turn: 30 },
      hat: { turn: 12, move: [3, 3] },
      cape: { turn: 6 },
      leg: { turn: -118 },
      shin: { turn: 78 },
      'leg-far': { turn: -86 },
      'shin-far': { turn: 2 },
    },
    // Reverência, com o chapéu na mão
    cheer: {
      ...hold([22, 14], -112, [-44, -112]),
      torso: { turn: 40 },
      head: { turn: 2 },
      hat: { show: false },
      'held-hat': { show: true, turn: 150 },
      cape: { turn: -20 },
      leg: { turn: 6 },
      shin: { turn: -4 },
      'leg-far': { turn: -20 },
      'shin-far': { turn: 12 },
    },
  },
  hand: [46, -122],
}
