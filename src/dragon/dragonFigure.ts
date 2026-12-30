import { sketch, type Dot, type Pencil, type Shade } from '../sections/story/pencil'
import type { DragonFigure, Part, Turn } from './types'

/*
 * O dragão, de perfil para a esquerda, sentado como um gato enorme. Cada peça é uma função; as que
 * giram passam por baixo da vizinha na junta, e por isso não têm contorno ali.
 */

/** Pontos escritos como 'x y, x y', para o desenho caber na tela. */
const dots = (path: string) =>
  path.split(', ').map((pair): Dot => {
    const [x, y] = pair.split(' ').map(Number)
    return [x, y]
  })

/** Tira entre duas bordas (as duas de cima para baixo), com contorno só nos lados. */
function strip(p: Pencil, front: Dot[], back: Dot[], shade: Shade = 0) {
  p.plane([...front, ...[...back].reverse()], shade, { edge: 0 })
  p.line(front, { loose: false })
  p.line(back, { strong: true, loose: false })
}

/** Espinhos ao longo de uma borda, inclinados para trás e cada vez menores. */
function spikes(p: Pencil, edge: Dot[], from: number, to: number) {
  edge.slice(1).forEach((end, index) => {
    const start = edge[index]
    const long = Math.hypot(end[0] - start[0], end[1] - start[1])
    const [dx, dy] = [(end[0] - start[0]) / long, (end[1] - start[1]) / long]
    const size = from + ((to - from) * index) / Math.max(1, edge.length - 2)
    const at = (along: number, out: number): Dot => [
      start[0] + dx * along + dy * out,
      start[1] + dy * along - dx * out,
    ]
    const middle = long / 2
    p.plane(
      [
        at(middle - size * 0.5, -3),
        at(middle + size * 0.25, size * 0.75),
        at(middle + size * 0.85, size * 1.15),
        at(middle + size * 0.5, -3),
      ],
      4,
    )
  })
}

/** Placas da barriga: a faixa entre duas bordas, cortada por riscos paralelos. */
function plates(p: Pencil, outer: Dot[], inner: Dot[]) {
  p.plane([...outer, ...[...inner].reverse()], 1, { edge: 0 })
  p.line(inner, { weight: 0.8 })
  outer.forEach((dot, index) => {
    if (index === 0) return
    const [a, b] = [outer[index - 1], inner[index - 1]]
    const half: Dot = [(a[0] + dot[0]) / 2, (a[1] + dot[1]) / 2]
    const halfIn: Dot = [(b[0] + inner[index][0]) / 2, (b[1] + inner[index][1]) / 2 + 5]
    p.line([half, halfIn], { weight: 0.8 })
    p.line([dot, [inner[index][0], inner[index][1] + 5]], { weight: 0.8 })
  })
}

/** Escamas soltas: um V aqui e ali, para dizer que é couro. */
function scales(p: Pencil, spots: Dot[]) {
  spots.forEach(([x, y]) =>
    p.line(
      [
        [x - 7, y - 4],
        [x - 1, y + 4],
        [x + 8, y - 2],
      ],
      { weight: 0.7, loose: false },
    ),
  )
}

/** Garras apontando para a esquerda, a partir da ponta de cada dedo. */
function claws(p: Pencil, toes: Dot[], size = 17) {
  toes.forEach(([x, y]) =>
    p.plane(
      [
        [x + 3, y - 8],
        [x - size * 0.6, y - 4],
        [x - size, y + 8],
        [x + 2, y + 4],
      ],
      4,
    ),
  )
}

const tail = sketch(21, (p) => {
  const top = dots(
    '520 390, 575 420, 612 452, 600 474, 540 476, 440 474, 340 478, 240 470, 186 474',
  )
  const low = dots(
    '500 470, 558 468, 575 466, 560 460, 530 502, 440 503, 340 502, 240 488, 184 484',
  )
  p.plane(
    [
      ...top,
      [184, 484],
      [240, 490],
      [340, 502],
      [440, 504],
      [560, 502],
      [618, 492],
      [638, 462],
      [622, 430],
      [570, 390],
    ],
    0,
    { edge: 0 },
  )
  p.plane(
    dots(
      '340 492, 440 490, 560 492, 626 470, 618 492, 560 502, 440 504, 340 502, 240 490, 240 482',
    ),
    2,
    { edge: 0, angle: -0.5 },
  )
  p.line(
    dots(
      '540 372, 590 398, 624 430, 638 462, 620 490, 560 502, 440 504, 340 502, 240 490, 184 484',
    ),
    { strong: true },
  )
  p.line(top.slice(2))
  spikes(p, dots('560 384, 592 400, 622 430, 638 460'), 17, 13)
  p.line([low[8], [186, 474]], { loose: false })
  // Ponta de lança
  p.plane(dots('192 480, 178 452, 150 462, 104 478, 148 492, 176 503'), 3, { angle: 0.4 })
  p.line(dots('104 478, 192 480'), { weight: 0.8 })
})

/** Asa de morcego: do punho saem os dedos, e a membrana recorta para dentro entre eles. */
function drawWing(p: Pencil, far: boolean) {
  const wrist: Dot = [436, 62]
  const tips = dots('566 8, 636 96, 634 208, 566 300')
  const dips = dots('570 76, 592 160, 566 238')
  const tones: Shade[] = far ? [2, 2, 3] : [0, 1, 2]
  const joints = dots('506 26, 548 76, 540 138, 500 206')
  tones.forEach((tone, index) =>
    p.plane(
      [wrist, joints[index], tips[index], dips[index], tips[index + 1], joints[index + 1]],
      tone,
      { angle: 0.5 + index * 0.3 },
    ),
  )
  p.plane(
    [wrist, joints[3], tips[3], [508, 292], [452, 318], [398, 268], [472, 190]],
    far ? 3 : 1,
    { angle: 1.2 },
  )
  tips.forEach((tip, index) => p.line([wrist, joints[index], tip], { strong: index < 3 }))
  if (!far) {
    p.line(dots('470 100, 500 122, 520 160'), { faint: true })
    p.line(dots('480 214, 510 250, 516 284'), { faint: true })
  }
  // Braço: ombro, cotovelo e punho
  p.plane(dots('384 262, 440 190, 462 172, 486 188, 470 214, 420 292'), far ? 1 : 0)
  p.plane(dots('458 186, 438 120, 422 66, 444 52, 456 72, 470 126, 488 184, 474 200'), far ? 1 : 0)
  p.line(dots('384 262, 440 190, 458 176, 438 120, 422 66'), { strong: true, loose: false })
  p.plane(dots('424 72, 404 46, 402 16, 420 38, 444 54'), 4)
}
const wing = sketch(31, (p) => drawWing(p, false))
const wingFar = sketch(32, (p) => drawWing(p, true))

const back = dots('346 200, 372 208, 414 226, 452 252, 490 286, 526 326, 554 372')
const body = sketch(41, (p) => {
  p.plane(
    [
      [300, 226],
      ...back,
      [572, 430],
      [560, 484],
      [470, 480],
      [380, 462],
      [312, 420],
      [276, 366],
      [262, 304],
      [272, 254],
    ],
    0,
    { edge: 0 },
  )
  p.plane(dots('400 300, 470 316, 440 400, 430 474, 380 462, 330 432, 380 380'), 2, {
    edge: 0,
    angle: -0.9,
  })
  p.plane(dots('490 286, 526 326, 554 372, 572 430, 530 400, 500 340'), 1, { edge: 0 })
  p.line(back, { strong: true })
  p.line(dots('272 254, 262 304, 276 366, 312 420, 380 462, 470 480'), { strong: true })
  plates(
    p,
    dots('264 280, 262 304, 268 336, 276 366, 292 394, 312 420, 346 444, 380 462'),
    dots('284 278, 284 304, 290 332, 300 358, 318 382, 340 402, 370 422, 404 436'),
  )
  spikes(p, back, 26, 20)
  scales(p, dots('430 262, 456 290, 478 322, 424 300'))
  // A escama que falta: o ponto fraco
  p.plane(dots('306 304, 320 326, 308 352, 294 328'), 3, { orange: true })
  p.line(dots('306 302, 322 326, 308 354, 292 328, 306 302'), { strong: true, loose: false })
})

/** Pata da frente: placa do ombro e braço; o antebraço é outra peça. */
const upperArm = (seed: number, tone: Shade) =>
  sketch(seed, (p) => {
    p.plane(dots('338 286, 378 262, 414 280, 424 330, 414 388, 384 412, 352 392, 334 340'), tone, {
      edge: 0,
    })
    p.plane(dots('414 280, 424 330, 414 388, 384 412, 388 340'), 2, { edge: 0 })
    p.line(dots('348 384, 334 340, 338 286, 378 262'), { strong: true })
    p.line(dots('378 262, 414 280, 424 330, 414 388, 396 406'))
    if (tone === 0) scales(p, dots('362 300, 384 318, 356 334, 378 352'))
  })

const forearm = (seed: number, tone: Shade) =>
  sketch(seed, (p) => {
    p.plane(dots('352 372, 412 384, 404 412, 376 450, 364 478, 326 474, 334 436'), tone, {
      edge: 0,
    })
    p.plane(dots('412 384, 404 412, 376 450, 364 478, 350 476, 362 436, 386 396'), 2, { edge: 0 })
    p.line(dots('350 380, 334 436, 324 472'), { strong: true })
    p.line(dots('414 386, 404 412, 376 450, 366 478'))
  })

/** Mão com três dedos, que apoia no chão ou avança. */
const handOf = (seed: number, tone: Shade) =>
  sketch(seed, (p) => {
    p.plane(dots('328 462, 366 470, 376 492, 366 501, 286 501, 280 490, 300 472'), tone)
    p.line(dots('304 501, 308 486, 326 474'))
    p.line(dots('334 501, 336 486, 346 476'))
    claws(p, dots('284 492, 308 494, 338 494'))
  })

const thigh = sketch(61, (p) => {
  p.plane(
    dots(
      '396 430, 408 376, 446 336, 496 328, 542 352, 570 402, 566 456, 532 490, 440 488, 408 468',
    ),
    0,
    { edge: 0 },
  )
  p.plane(dots('542 352, 570 402, 566 456, 532 490, 470 488, 520 450, 536 400'), 2, { edge: 0 })
  p.line(dots('412 466, 396 430, 408 376, 446 336, 496 328, 542 352, 570 402, 566 456, 540 486'), {
    strong: true,
  })
  p.line(dots('424 420, 434 386, 462 362'), { faint: true })
  scales(p, dots('470 372, 496 392, 462 410, 488 428, 516 380'))
  p.plane(dots('420 462, 470 458, 530 474, 548 501, 376 501, 368 488, 386 472'), 0)
  p.line(dots('396 501, 400 486, 418 472'))
  p.line(dots('430 501, 434 486, 450 474'))
  claws(p, dots('374 491, 400 494, 434 494'), 20)
})

const nape = dots('312 140, 330 176, 360 206, 402 232')
const neck = sketch(71, (p) => {
  const throat = dots('238 160, 236 196, 246 236, 264 270, 288 300')
  strip(p, throat, [...nape, [406, 252]])
  p.plane(dots('312 140, 330 176, 360 206, 402 232, 406 252, 350 260, 306 206, 292 160'), 2, {
    edge: 0,
    angle: -0.6,
  })
  p.plane(dots('288 300, 330 318, 406 252, 350 250'), 0, { edge: 0 })
  plates(p, throat, dots('262 162, 262 192, 272 226, 292 256, 318 282'))
  p.line(throat, { strong: true, loose: false })
  p.line(nape, { strong: true, loose: false })
  spikes(p, nape, 26, 28)
  scales(p, dots('284 196, 300 226, 326 250, 288 170'))
})

const neckTop = sketch(72, (p) => {
  const throat = dots('272 112, 250 136, 238 164, 240 186')
  const top = dots('322 84, 324 112, 314 142, 322 168')
  strip(p, throat, top)
  p.plane([...top, [300, 170], [296, 136], [302, 108]], 2, { edge: 0, angle: -0.6 })
  plates(p, throat, dots('288 122, 270 142, 262 166, 264 184'))
  p.line(throat, { strong: true, loose: false })
  spikes(p, top.slice(0, 3), 20, 24)
})

const head = sketch(81, (p) => {
  p.plane(dots('240 58, 258 30, 296 8, 340 0, 384 6, 342 12, 306 24, 284 62'), 4)
  p.plane(dots('300 92, 346 92, 312 108, 342 122, 300 122'), 4)
  p.plane(
    dots(
      '98 114, 100 98, 116 86, 142 84, 180 76, 204 56, 240 50, 286 60, 320 88, 314 122, 276 138, 236 128, 190 128, 150 120, 116 126',
    ),
    0,
  )
  p.plane(dots('236 128, 252 100, 296 92, 314 122, 276 138'), 2, { edge: 0 })
  p.plane(dots('116 108, 186 100, 236 128, 190 128, 150 120, 116 126'), 1, { edge: 0 })
  p.line(dots('98 114, 100 98, 116 86, 142 84, 180 76, 204 56, 240 50'), {
    strong: true,
    loose: false,
  })
  p.line(dots('98 114, 116 126, 150 120, 190 128, 236 128, 276 138'), {
    strong: true,
    loose: false,
  })
  p.line(dots('240 104, 256 98, 280 104'))
  p.line(dots('130 100, 160 96, 186 98'), { weight: 0.8 })
  p.line(dots('146 90, 152 98'), { weight: 0.7 })
  p.line(dots('164 86, 170 95'), { weight: 0.7 })
  p.plane(dots('106 104, 112 95, 124 95, 118 104'), 4)
  p.plane(dots('262 66, 286 44, 326 30, 360 28, 398 40, 360 41, 332 46, 306 60, 292 78'), 4)
  // Anéis do chifre
  p.plane(dots('284 47, 289 44, 309 58, 305 60'), 0, { edge: 0 })
  p.plane(dots('302 38, 307 36, 322 50, 318 52'), 0, { edge: 0 })
  // Olheira de quem já viu herói demais
  p.line(dots('206 101, 226 105, 246 98'), { weight: 0.8, loose: false })
  p.line(dots('256 60, 270 74, 296 80'), { strong: true, loose: false })
  // Presas de cima
  const fang = (x: number, y: number, size: number) =>
    p.plane(
      [
        [x - 5, y - 2],
        [x + 5, y - 1],
        [x - 1, y + size],
      ],
      0,
      { edge: 0.8 },
    )
  fang(120, 126, 18)
  fang(136, 124, 10)
  fang(156, 123, 13)
  fang(174, 126, 10)
  fang(194, 129, 12)
})

/** Arcada pesada por cima do olho: é ela que dá o tédio. */
const brow = (p: Pencil) => {
  p.plane(dots('190 78, 206 60, 244 62, 262 76, 236 80, 212 86'), 2, { angle: 0.3 })
  p.line(dots('188 78, 212 87, 238 81, 264 77'), { strong: true, loose: false })
}
const eye = sketch(82, (p) => {
  p.plane(dots('204 82, 240 78, 246 88, 230 99, 212 96'), 0)
  p.plane(dots('214 80, 234 78, 235 92, 226 98, 216 94'), 3, { orange: true, edge: 0.8 })
  p.plane(dots('223 80, 228 80, 227 97, 223 96'), 4)
  brow(p)
})
const lid = sketch(83, (p) => {
  p.plane(dots('202 82, 242 78, 248 90, 230 99, 210 97'), 1, { edge: 0.8 })
  p.line(dots('204 92, 218 98, 234 97, 250 88'), { strong: true, loose: false })
  brow(p)
})

const jaw = sketch(84, (p) => {
  p.plane(dots('276 100, 196 94, 160 126, 250 136'), 3, { edge: 0 })
  p.plane(dots('250 122, 200 116, 150 122, 136 130, 240 136'), 1)
  const fang = (x: number, y: number, size: number) =>
    p.plane(
      [
        [x - 5, y + 3],
        [x + 5, y + 3],
        [x, y - size],
      ],
      0,
      { edge: 0.8 },
    )
  fang(128, 130, 15)
  fang(146, 130, 11)
  fang(166, 131, 12)
  fang(186, 132, 9)
  p.plane(dots('136 150, 140 176, 158 150'), 4)
  p.plane(
    dots(
      '112 130, 150 130, 200 134, 250 128, 300 116, 292 138, 252 154, 190 150, 134 156, 114 146',
    ),
    0,
  )
  p.plane(dots('114 146, 190 142, 250 144, 292 138, 252 154, 190 150, 134 156'), 2, { edge: 0 })
  p.line(dots('112 130, 114 146, 134 156, 190 150, 252 154, 292 138'), {
    strong: true,
    loose: false,
  })
})

const headPart: Part = {
  name: 'head',
  marks: head,
  pivot: [294, 102],
  behind: [{ name: 'jaw', marks: jaw, pivot: [270, 118] }],
  parts: [
    { name: 'eye', marks: eye, pivot: [226, 88] },
    { name: 'lid', marks: lid, pivot: [226, 88], hidden: true },
  ],
}
const neckPart: Part = {
  name: 'neck',
  marks: neck,
  pivot: [350, 262],
  parts: [{ name: 'neck-top', marks: neckTop, pivot: [276, 162], parts: [headPart] }],
}

const armPart = (name: string, seed: number, tone: Shade): Part => ({
  name,
  marks: upperArm(seed, tone),
  pivot: [378, 312],
  behind: [
    {
      name: `${name}-low`,
      marks: forearm(seed + 1, tone),
      pivot: [384, 390],
      parts: [{ name: `${name}-hand`, marks: handOf(seed + 2, tone), pivot: [346, 474] }],
    },
  ],
})

/** Patas estendidas no chão, com o corpo deitado. */
const lying = {
  arm: { turn: 15, move: [0, 22] },
  'arm-low': { turn: 80 },
  'arm-hand': { turn: -80 },
  'arm-far': { turn: 15, move: [-44, 10] },
  'arm-far-low': { turn: 78 },
  'arm-far-hand': { turn: -78 },
} satisfies Record<string, Turn>

const shut = { eye: { show: false }, lid: { show: true } }

export const dragon: DragonFigure = {
  parts: [
    { name: 'tail', marks: tail, pivot: [560, 470] },
    {
      name: 'body',
      marks: body,
      pivot: [540, 490],
      behind: [{ name: 'wing-far', marks: wingFar, pivot: [400, 268] }, armPart('arm-far', 51, 1)],
      parts: [{ name: 'wing', marks: wing, pivot: [410, 268] }, neckPart, armPart('arm', 55, 0)],
    },
    { name: 'thigh', marks: thigh, pivot: [500, 480] },
  ],
  poses: {
    idle: { 'arm-far': { move: [-52, -6] }, 'wing-far': { turn: -9, move: [-14, 4] } },
    asleep: {
      ...shut,
      body: { turn: -15 },
      wing: { turn: 66, scale: [0.6, 0.95] },
      'wing-far': { turn: 56, scale: [0.6, 0.9] },
      neck: { turn: -83 },
      'neck-top': { turn: -12 },
      head: { turn: 110 },
      ...lying,
    },
    inhale: {
      body: { turn: 5 },
      wing: { turn: -16, scale: [1.05, 1.08] },
      'wing-far': { turn: -42, move: [-20, 0] },
      neck: { turn: 24 },
      'neck-top': { turn: 12 },
      head: { turn: -4 },
      jaw: { turn: -14 },
      arm: { turn: -5 },
      'arm-far': { turn: -5, move: [-52, -6] },
    },
    fire: {
      body: { turn: -5 },
      wing: { turn: -8 },
      'wing-far': { turn: -30, move: [-20, 0] },
      neck: { turn: -38 },
      'neck-top': { turn: -30 },
      head: { turn: 46 },
      jaw: { turn: -34 },
      arm: { turn: 5 },
      'arm-far': { turn: 5, move: [-52, -6] },
    },
    claw: {
      body: { turn: -3 },
      wing: { turn: -12 },
      'wing-far': { turn: -34, move: [-20, 0] },
      neck: { turn: -12 },
      'neck-top': { turn: -8 },
      head: { turn: 10 },
      jaw: { turn: -10 },
      arm: { turn: 62 },
      'arm-low': { turn: 30 },
      'arm-hand': { turn: -52 },
      'arm-far': { turn: 3, move: [-52, -6] },
    },
    hit: {
      ...shut,
      body: { turn: 4 },
      wing: { turn: -26 },
      'wing-far': { turn: -52, move: [-20, 0] },
      neck: { turn: 20 },
      'neck-top': { turn: 26 },
      head: { turn: 4 },
      jaw: { turn: -22 },
      arm: { turn: 14 },
      'arm-far': { turn: -4, move: [-52, -6] },
    },
    drowsy: {
      ...shut,
      wing: { turn: 20, scale: [0.95, 0.85] },
      'wing-far': { turn: 4, scale: [0.95, 0.85] },
      neck: { turn: -34 },
      'neck-top': { turn: -20 },
      head: { turn: 34 },
      jaw: { turn: -30 },
      'arm-far': { move: [-52, -6] },
    },
    beaten: {
      body: { turn: -15 },
      wing: { turn: 88, scale: [0.8, 0.9] },
      'wing-far': { turn: 60, scale: [0.75, 0.8] },
      neck: { turn: -88 },
      'neck-top': { turn: 0 },
      head: { turn: 103 },
      jaw: { turn: 3 },
      ...lying,
    },
  },
  mouth: [52, 350],
  chest: [307, 328],
}
