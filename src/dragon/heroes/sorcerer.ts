import { limb } from '../../sections/linePeople'
import { blob, round } from '../../sections/lineStrokes'
import { sketch, type Dot, type Pencil } from '../../sections/story/pencil'
import type { HeroFigure } from '../types'

/*
 * O feiticeiro: um estudioso de túnica, coque, óculos e barba, com o livro aberto numa das mãos.
 * Os braços são desenhados na horizontal, para a direita, e cada pose gira ombro e cotovelo.
 */

/** Pontos escritos como no atributo `points` do SVG; `at` e `size` põem a peça no lugar. */
const dots = (text: string, at: Dot = [0, 0], size = 1): Dot[] =>
  text.split(' ').map((pair) => {
    const [x, y] = pair.split(',').map(Number)
    return [at[0] + x * size, at[1] + y * size]
  })

const draw = (seed: number, strokes: (pencil: Pencil) => void) => sketch(seed, strokes, 1.5)

const HIP: Dot = [0, -66]
const NECK: Dot = [3, -115]
const NEAR: Dot = [-3, -107]
const FAR: Dot = [9, -107]
/** Palma aberta na pose de ataque. */
const HAND: Dot = [64, -128]

const skirt = draw(231, (pencil) => {
  blob(pencil, dots('12,-7 26,-8 36,-3 37,1 11,1'), 4)
  blob(pencil, dots('-10,-6 4,-7 13,-2 14,1.5 -11,1.5'), 4)
  blob(pencil, dots('-12,-72 10,-72 17,-54 22,-30 32,-7 14,-3 -8,-5 -27,-2 -36,-8 -23,-40'), 0, {
    edge: 1,
  })
  // Lado da sombra e dobras do pano
  pencil.plane(dots('-12,-72 -5,-70 -11,-38 -17,-4 -27,-2 -36,-8 -23,-40'), 2, {
    angle: 1.75,
    edge: 0.5,
  })
  pencil.plane(dots('4,-60 8,-60 17,-30 18,-4 10,-4 9,-30'), 1, { angle: 1.4, edge: 0 })
  pencil.line(dots('-2,-60 -3,-34 -7,-8'), { weight: 0.7 })
  pencil.line(dots('6,-62 13,-34 17,-7'), { weight: 0.7 })
  // Barra bordada
  pencil.line(dots('-33,-14 -20,-9 -6,-11 13,-10 29,-13'), { weight: 0.8, strong: true })
})

const torso = draw(232, (pencil) => {
  blob(pencil, dots('-15,-62 -18,-88 -14,-107 -5,-117 9,-117 16,-106 17,-88 13,-62'), 0, {
    edge: 1,
  })
  pencil.plane(dots('-15,-62 -18,-88 -14,-107 -5,-117 -6,-92 -5,-62'), 2, { angle: 1.3, edge: 0 })
  // Gola cruzada
  pencil.line(dots('9,-116 6,-100 -4,-78'), { weight: 0.9, strong: true })
  pencil.line(dots('13,-110 10,-97 2,-78'), { weight: 0.6 })
  // Capuz baixado, em volta do pescoço
  blob(pencil, dots('-8,-106 -19,-109 -23,-119 -15,-128 -4,-124 5,-116 13,-113 10,-107'), 3, {
    angle: 0.6,
    edge: 0.9,
  })
  // Cinto, com a ponta caída e a bolsa
  blob(pencil, dots('-16,-74 15,-74 15,-66 -16,-66'), 4)
  blob(pencil, dots('5,-68 10,-68 12,-46 8,-42 5,-47'), 3, { edge: 0.7 })
  blob(pencil, dots('-15,-67 -3,-67 -2,-54 -9,-50 -16,-55'), 0, { edge: 0.8 })
  pencil.line(dots('-16,-61 -9,-58 -2,-61'), { weight: 0.7 })
})

const head = draw(233, (pencil) => {
  const at = (text: string) => dots(text, NECK, 1.16)
  blob(pencil, at('-5,4 -4,-8 4,-7 6,4'), 1, { edge: 0.7 })
  blob(pencil, at('-5,-18 2,-24 9,-21 10,-15 14,-10.5 10,-9 9,-4 3,-2 -4,-8'), 0, { edge: 0.9 })
  // Barba e bigode
  blob(pencil, at('-2,-12 2,-8 6,-9 11,-8.5 12,-2 10,5 6,11 2,5 -3,-3'), 3, {
    angle: 1.4,
    edge: 0.8,
  })
  pencil.line(at('6,-6 10,-6'), { weight: 0.6, strong: true, loose: false })
  // Cabelo puxado para o coque
  blob(pencil, at('11,-20 7,-26 0,-28 -7,-24 -10,-16 -6,-10 -2,-12 -1,-16 4,-20'), 3, {
    angle: 0.3,
    edge: 0.9,
  })
  blob(pencil, at('-6,-23 -7,-28 -11,-32 -16,-31 -19,-27 -17,-22 -12,-19 -8,-20'), 3, {
    angle: 1.2,
    edge: 0.9,
  })
  blob(pencil, at('-5,-27 -9,-19 -12,-20 -8,-28'), 4)
  // Óculos, olho e orelha
  pencil.line(at('4,-17 7,-18.5 10,-17 9.5,-13.5 6,-13 4,-14.5 4,-17'), {
    weight: 0.6,
    strong: true,
    loose: false,
  })
  pencil.line(at('4,-16 -2,-15'), { weight: 0.6, strong: true, loose: false })
  pencil.line(at('7.4,-16.5 7.5,-14.5'), { weight: 0.9, strong: true, loose: false })
  pencil.line(at('-3,-13 -0.5,-14.5 -1,-10'), { weight: 0.6, loose: false })
})

/** Do ombro ao cotovelo: a manga, já larga. */
const upper = (seed: number, [x, y]: Dot, shade: 0 | 2) =>
  draw(seed, (pencil) => {
    blob(pencil, dots('-7,-6 2,-9 25,-7 30,0 26,10 4,9 -6,6', [x, y]), shade, {
      angle: 0.5,
      edge: 0.9,
    })
    pencil.line(dots('6,3 16,5 25,4', [x, y]), { weight: 0.6 })
  })

/** Antebraço: a manga em sino pende do punho, e por ela sai o braço magro. */
const sleeve = (pencil: Pencil, [x, y]: Dot, shade: 0 | 2) => {
  blob(pencil, limb(dots('12,0 30,0', [x, y]), [8, 6]), 0, { edge: 0.7 })
  blob(pencil, dots('-5,-6 6,-7 21,-6 24,3 24,19 17,27 8,20 -4,9', [x, y]), shade, {
    angle: 0.5,
    edge: 0.95,
  })
  // Boca da manga, escura por dentro
  blob(pencil, dots('21,-6 24,3 24,19 18,26 18,10', [x, y]), 4)
  pencil.line(dots('0,2 9,6 14,17', [x, y]), { weight: 0.6 })
}

const nearElbow: Dot = [NEAR[0] + 24, NEAR[1]]
const forearm = draw(236, (pencil) => {
  sleeve(pencil, nearElbow, 0)
  // Mão aberta: palma, quatro dedos em leque e o polegar
  const at = (text: string) => dots(text, [nearElbow[0] + 30, nearElbow[1]])
  for (const finger of ['5,-3 11,-9 14,-14', '7,-2 15,-5 20,-8', '7,0 16,0 21,-1', '6,3 14,5 18,6'])
    blob(pencil, limb(at(finger), [3.4, 3, 2.2]), 0, { edge: 0.6 })
  blob(pencil, limb(at('1,3 4,8 8,11'), [3.6, 3, 2.2]), 0, { edge: 0.6 })
  blob(pencil, at('-3,-3 3,-5 8,-4 9,1 7,5 1,5 -3,3'), 0, { edge: 0.7 })
})

const farElbow: Dot = [FAR[0] + 22, FAR[1]]
const palm: Dot = [farElbow[0] + 31, farElbow[1]]
const farForearm = draw(237, (pencil) => {
  sleeve(pencil, farElbow, 2)
  blob(pencil, round(palm[0], palm[1], 4.5, 6), 0, { edge: 0.7 })
})

const book = draw(238, (pencil) => {
  const at = (text: string) => dots(text, palm)
  // Fita que marca a página, por baixo das folhas
  pencil.plane(at('1,-3 5,-3 7,9 4,7 2,11'), 3, { orange: true, edge: 0.6 })
  blob(pencil, at('-25,-10 -10,-9 1,1 13,-7 27,-6 31,-24 27,-24 0,-10 -20,-27'), 4)
  blob(pencil, at('-23,-12 -11,-12 1,-4 4,-20 -7,-28 -19,-28'), 0, { edge: 0.9 })
  blob(pencil, at('1,-4 12,-11 26,-9 30,-25 17,-27 4,-20'), 0, { edge: 0.9 })
  for (const step of [0, 4, 8]) {
    pencil.line(
      at(`${-17 + step / 4},${-24 + step} ${-8 + step / 4},${-23.5 + step} ${-1},${-18 + step}`),
      { weight: 0.5 },
    )
    pencil.line(
      at(
        `${7 - step / 4},${-18 + step} ${16 - step / 4},${-23 + step} ${25 - step / 4},${-21.5 + step}`,
      ),
      { weight: 0.5 },
    )
  }
  // Polegar por cima da folha
  blob(pencil, limb(at('-3,2 1,-4 3,-9'), [4, 3.4, 2.4]), 0, { edge: 0.6 })
})

export const sorcerer: HeroFigure = {
  parts: [
    {
      name: 'body',
      marks: [],
      pivot: [0, 0],
      parts: [
        { name: 'skirt', marks: skirt, pivot: [0, 0] },
        {
          name: 'torso',
          marks: torso,
          pivot: HIP,
          behind: [
            {
              name: 'arm-far',
              marks: upper(234, FAR, 2),
              pivot: FAR,
              parts: [
                {
                  name: 'forearm-far',
                  marks: farForearm,
                  pivot: farElbow,
                  parts: [{ name: 'book', marks: book, pivot: palm }],
                },
              ],
            },
          ],
          parts: [
            { name: 'head', marks: head, pivot: NECK },
            {
              name: 'arm',
              marks: upper(235, NEAR, 0),
              pivot: NEAR,
              behind: [{ name: 'forearm', marks: forearm, pivot: nearElbow }],
            },
          ],
        },
      ],
    },
  ],
  poses: {
    idle: {
      'arm-far': { turn: 62 },
      'forearm-far': { turn: -72 },
      book: { turn: 8 },
      arm: { turn: 98 },
      forearm: { turn: -34 },
    },
    // Lê o feitiço, com a mão já no alto
    ready: {
      skirt: { scale: [1.08, 1] },
      torso: { turn: -5, move: [-3, 0] },
      head: { turn: 16 },
      'arm-far': { turn: 50 },
      'forearm-far': { turn: -74 },
      book: { turn: 14 },
      arm: { turn: -156 },
      forearm: { turn: 62 },
    },
    attack: {
      skirt: { scale: [1.12, 0.98] },
      torso: { turn: 16, move: [3, 2] },
      head: { turn: -24 },
      'arm-far': { turn: 104 },
      'forearm-far': { turn: -72 },
      book: { turn: -34 },
      arm: { turn: -26 },
      forearm: { turn: -22 },
    },
    block: {
      skirt: { scale: [1.16, 0.93] },
      torso: { turn: -12, move: [-4, 5] },
      head: { turn: 20 },
      'arm-far': { turn: 14 },
      'forearm-far': { turn: -50 },
      book: { turn: 100 },
      arm: { turn: 22 },
      forearm: { turn: -62 },
    },
    hurt: {
      body: { turn: -15, move: [-14, 0] },
      torso: { turn: -16 },
      head: { turn: -14 },
      'arm-far': { turn: -20 },
      'forearm-far': { turn: -20 },
      book: { turn: 60 },
      arm: { turn: 30 },
      forearm: { turn: -20 },
    },
    // De joelhos, com a túnica espalhada e o livro no chão
    down: {
      skirt: { scale: [1.4, 0.5] },
      torso: { turn: 26, move: [-4, 34] },
      head: { turn: 34 },
      'arm-far': { turn: 50 },
      'forearm-far': { turn: -40 },
      book: { turn: -30, move: [6, 10] },
      arm: { turn: 72 },
      forearm: { turn: -52 },
    },
    cheer: {
      torso: { turn: -7 },
      head: { turn: -12 },
      'arm-far': { turn: -48 },
      'forearm-far': { turn: -12 },
      book: { turn: 56 },
      arm: { turn: -118 },
      forearm: { turn: 22 },
    },
  },
  hand: HAND,
}
