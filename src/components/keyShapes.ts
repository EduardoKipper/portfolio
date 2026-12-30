import { randomFrom } from '../sections/story/cityGeometry'
import { sketch, type Dot, type Mark, type Pencil } from '../sections/story/pencil'

/*
 * Teclas a lápis, usadas no piano da página Sobre e no teclado de projetos da capa. Cada peça estica
 * só no sentido do próprio traço (keyDrawing.tsx), então a linha não engrossa nem afina com a tela.
 */

/** Medidas em que as peças foram desenhadas, em pixels. */
export const EDGE = 340
export const RIM = 240

/** Divisa entre duas teclas brancas: três versões, que às vezes passam da frente da tecla. */
export const edges: Mark[][] = [
  sketch(3, (pencil) =>
    pencil.line(
      [
        [0, 0],
        [0.9, 120],
        [-0.7, 236],
        [0.3, EDGE + 5],
      ],
      { loose: false, weight: 1.3 },
    ),
  ),
  sketch(8, (pencil) => {
    pencil.line(
      [
        [-0.4, 0],
        [0.6, 150],
        [0, 262],
      ],
      { weight: 1.2 },
    )
    pencil.line(
      [
        [0.8, 246],
        [0, EDGE],
      ],
      { loose: false, weight: 1.35 },
    )
  }),
  sketch(15, (pencil) =>
    pencil.line(
      [
        [0.4, 0],
        [-0.6, 104],
        [0.8, 210],
        [-0.3, EDGE - 3],
      ],
      { loose: false, weight: 1.2 },
    ),
  ),
]

/** Quina da frente da tecla branca e, por baixo, o fim dela. */
export const rims: Mark[][] = [21, 34, 47].map((seed, index) =>
  sketch(seed, (pencil) => {
    const tilt = index - 1
    pencil.line([
      [-2, 0.5 * tilt],
      [RIM * 0.55, 0.6],
      [RIM + 3, -0.5 * tilt],
    ])
  }),
)

/** Linha comprida do corpo do piano, que passa das teclas e termina solta. */
export const rail: Mark[] = sketch(62, (pencil) => {
  pencil.line(
    [
      [-14, 0.4],
      [420, -0.5],
      [838, 0.6],
    ],
    { strong: true, weight: 0.8 },
  )
  pencil.line(
    [
      [820, -0.4],
      [1130, 0.8],
      [1218, 0],
    ],
    { strong: true, weight: 0.8 },
  )
})

/** Feltro: tira de grafite forte onde as teclas entram no piano. */
export const felt: Mark[] = sketch(70, (pencil) =>
  pencil.plane(
    [
      [0, 0.6],
      [540, 0],
      [1200, 0.8],
      [1200, 7.4],
      [700, 8],
      [0, 7.2],
    ],
    4,
    { angle: 0.02 },
  ),
)

interface BlackKey {
  width: number
  height: number
  /** Altura da frente, que desce inclinada do tampo até as brancas. */
  front: number
  marks: Mark[]
  shadow: Mark[]
  lit: Mark[]
}

/**
 * Tecla preta: tampo cheio de grafite com um reflexo em papel, lado à luz e frente hachurada.
 * A sombra vai até `cast`, em larguras da tecla.
 */
function blackKey(
  seed: number,
  width: number,
  height: number,
  front: number,
  cast: number,
): BlackKey {
  const [left, right] = [width * 0.13, width * 0.87]
  const top = height - front
  const tip: Dot[] = [
    [left, top],
    [right, top + 0.6],
    [width - 1, height],
    [1, height - 0.8],
  ]
  const deck: Dot[] = [
    [left - 1, 0],
    [width - 1, 0],
    [width - 0.6, height - 1],
    [right, top],
    [left, top],
  ]
  return {
    width,
    height,
    front,
    marks: sketch(seed, (pencil) => {
      pencil.plane(deck, 4, { angle: 1.4 })
      pencil.plane(
        [
          [0.6, 0],
          [left - 1, 0],
          [left, top],
          [1, height - 1],
        ],
        2,
        { angle: 1.25, edge: 0.7 },
      )
      pencil.plane(tip, 3, { angle: -0.25, edge: 0.9 })
      // O reflexo é papel que sobrou entre um risco e outro: tiras finas, no sentido do grafite.
      const shine = left + width * 0.12
      const strips = [
        [0, 0.08, 0.64, 0.055],
        [0.1, 0.05, 0.36, 0.035],
      ]
      for (const [side, from, to, thick] of strips) {
        const x = shine + side * width
        const lean = (to - from) * width * 0.05
        pencil.plane(
          [
            [x + lean, top * from],
            [x + lean + thick * width, top * (from + 0.02)],
            [x + thick * width * 1.2, top * (from + to) * 0.52],
            [x + thick * width * 0.6, top * to],
            [x - 0.4, top * (from + to) * 0.5],
          ],
          0,
          { edge: 0 },
        )
      }
    }),
    // A luz vem da esquerda: a sombra cai à direita e um pouco abaixo da tecla.
    shadow: sketch(seed + 1, (pencil) =>
      pencil.plane(
        [
          [width * 0.5, 0],
          [width * cast, 0],
          [width * (cast - 0.02), height + front * 0.1],
          [width * 1.02, height + front * 0.45],
          [width * 0.16, height + front * 0.4],
          [1, height - 2],
        ],
        2,
        { edge: 0, angle: -0.75 },
      ),
    ),
    lit: sketch(seed + 2, (pencil) => {
      pencil.plane(deck, 3, { orange: true, angle: -0.8, edge: 0 })
      pencil.plane(tip, 2, { orange: true, angle: -0.25, edge: 0.9 })
    }),
  }
}

export const pianoBlack = blackKey(81, 56, 200, 26, 1.24)
export const projectBlack = blackKey(90, 72, 92, 20, 1.13)

/** Lateral do piano: bloco de madeira que segura as teclas, com um lado à sombra. */
export const cheek: Mark[] = sketch(104, (pencil) => {
  pencil.plane(
    [
      [0, 6],
      [13, 0],
      [13, EDGE],
      [0, EDGE],
    ],
    0,
    { edge: 1.1 },
  )
  pencil.plane(
    [
      [13, 0],
      [19, 4],
      [19, EDGE],
      [13, EDGE],
    ],
    3,
    { angle: 0.7, edge: 0.9 },
  )
})

export const STAND = { width: 300, height: 128 }

/** Uma nota na pauta: cabeça cheia e inclinada, com a haste para cima. */
function note(pencil: Pencil, x: number, y: number, orange: boolean) {
  const head: Dot[] = [
    [-4.4, 1.2],
    [-1.8, -2.4],
    [3.2, -2.6],
    [4.4, -0.6],
    [1.8, 2.8],
    [-2.8, 3],
  ]
  const placed = head.map(([dx, dy]): Dot => [x + dx, y + dy])
  if (orange) pencil.line([...placed, placed[0]], { orange, weight: 1, loose: false })
  pencil.plane(placed, orange ? 3 : 4, { orange, edge: 0 })
  pencil.line(
    [
      [x + 3.8, y],
      [x + 4.2, y - 17],
    ],
    { orange, weight: orange ? 0.7 : 0.8, loose: false },
  )
}

/** Partitura aberta na estante. Só o comecinho está em laranja: é a parte que ele sabe. */
export const stand: Mark[] = sketch(118, (pencil) => {
  // Sombra da partitura no piano
  pencil.plane(
    [
      [262, 30],
      [284, 44],
      [280, 112],
      [262, 112],
    ],
    2,
    { edge: 0, angle: -0.75 },
  )
  // Folha da esquerda e folha da direita, com a dobra no meio
  pencil.plane(
    [
      [34, 12],
      [92, 5],
      [150, 14],
      [150, 110],
      [28, 110],
    ],
    0,
  )
  pencil.plane(
    [
      [150, 14],
      [208, 4],
      [266, 11],
      [272, 110],
      [150, 110],
    ],
    0,
  )
  pencil.plane(
    [
      [150, 14],
      [164, 11],
      [161, 109],
      [150, 110],
    ],
    2,
    { edge: 0, angle: 1.2 },
  )
  // Pautas: cinco linhas cada
  for (const top of [28, 70]) {
    for (let index = 0; index < 5; index += 1) {
      const y = top + index * 5.4
      pencil.line(
        [
          [44, y + 1],
          [92, y - 1.5],
          [140, y + 1.5],
        ],
        { faint: true, weight: 0.5 },
      )
      pencil.line(
        [
          [170, y + 1],
          [212, y - 1.5],
          [257, y + 1],
        ],
        { faint: true, weight: 0.5 },
      )
    }
  }
  const notes: [number, number, boolean][] = [
    [60, 48, true],
    [77, 43, true],
    [94, 37, true],
    [116, 45, false],
    [131, 42, false],
    [180, 46, false],
    [197, 40, false],
    [220, 48, false],
    [241, 43, false],
    [58, 89, false],
    [80, 84, false],
    [97, 90, false],
    [124, 82, false],
    [184, 84, false],
    [208, 90, false],
    [226, 85, false],
    [246, 80, false],
  ]
  for (const [x, y, orange] of notes) note(pencil, x, y, orange)
  // Régua da estante, onde a partitura se apoia
  pencil.plane(
    [
      [10, 109],
      [290, 109],
      [294, 119],
      [6, 119],
    ],
    1,
    { edge: 1.15 },
  )
  pencil.plane(
    [
      [6, 119],
      [294, 119],
      [290, 126],
      [12, 126],
    ],
    3,
    { edge: 0.6, angle: -0.3 },
  )
})

/** Ladrilho de hachura que repete sem emenda: riscos paralelos com espaço e comprimento irregulares. */
export const TILE = { width: 190, height: 46 }

function hatchTile(seed: number, count: number): string {
  const random = randomFrom(seed)
  const step = TILE.height / count
  let d = ''
  for (let index = 0; index < count; index += 1) {
    const y = ((index + 0.3 + random() * 0.4) * step).toFixed(1)
    const start = Math.round(random() * TILE.width)
    const length = TILE.width - Math.round(3 + random() * 8)
    const bend = (random() * 1.4 - 0.7).toFixed(1)
    // O risco sai por um lado do ladrilho e volta pelo outro.
    for (const x of [start, start - TILE.width]) d += `M${x} ${y}q${length / 2} ${bend} ${length} 0`
  }
  return d
}

export const hatch = hatchTile(5, 7)
