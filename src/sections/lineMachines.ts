import { BELT, MACHINE_EXIT, PANEL } from './lineView'
import { blob, round } from './lineStrokes'
import { sketch, type Dot, type Mark, type Pencil, type Shade } from './story/pencil'

/*
 * As duas máquinas da linha: construções tortas de planos retos, com a origem no chão, no meio da
 * frente. A primeira tem funil e chaminé; as outras, uma torre de telhado pontudo.
 */

function drawChimney(pencil: Pencil, x: number, foot: number, top: number, half: number) {
  pencil.plane(
    [
      [x - half - 3, foot - 4],
      [x - half, top],
      [x + half * 0.3, top + 5],
      [x + half * 0.4, foot],
    ],
    0,
  )
  pencil.plane(
    [
      [x + half * 0.4, foot],
      [x + half * 0.3, top + 5],
      [x + half, top - 2],
      [x + half + 3, foot - 8],
    ],
    3,
    { angle: 0.2 },
  )
  // Boca da chaminé: a borda da frente, a do lado e o vão
  const [left, fold, right] = [x - half - 6, x + half * 0.3, x + half + 6]
  pencil.plane(
    [
      [left, top - 12],
      [x + 2, top - 21],
      [right, top - 15],
      [fold, top - 5],
    ],
    1,
    { edge: 0.8 },
  )
  pencil.plane(
    [
      [left, top - 12],
      [fold, top - 5],
      [right, top - 15],
      [right, top],
      [fold, top + 11],
      [left, top + 4],
    ],
    4,
    { angle: 0.1 },
  )
}

/** Fumaça: dois riscos leves e quebrados. */
function drawSmoke(pencil: Pencil, x: number, y: number) {
  pencil.line(
    [
      [x, y],
      [x + 9, y - 14],
      [x + 1, y - 26],
      [x + 12, y - 40],
    ],
    { faint: true },
  )
  pencil.line(
    [
      [x + 13, y - 4],
      [x + 24, y - 18],
      [x + 18, y - 30],
      [x + 32, y - 44],
    ],
    { faint: true },
  )
}

/** Corpo comum: frente em papel, lateral hachurada, tampo, painel, mostrador e respiros. */
function drawBody(pencil: Pencil, top: number, side: Shade, chamfer: boolean) {
  pencil.plane(
    [
      [-150, 2],
      [-150, -14],
      [-120, -14],
      [-122, 4],
    ],
    4,
  )
  pencil.plane(
    [
      [28, 8],
      [28, -10],
      [58, -10],
      [56, 8],
    ],
    4,
  )
  pencil.plane(
    [
      [112, -8],
      [112, -20],
      [134, -24],
      [134, -10],
    ],
    4,
  )
  // Paredes que não são retas: abrem no meio e fecham no alto.
  const slope: Dot[] = chamfer
    ? [
        [-152, top + 40],
        [-136, top + 12],
        [-112, top],
      ]
    : [[-146, top]]
  pencil.plane([[-160, -8], [-165, -132], ...slope, [70, top + 14], [72, -128], [62, 0]], 0, {
    edge: 1.4,
  })
  pencil.plane(
    [
      [62, 0],
      [72, -128],
      [70, top + 14],
      [chamfer ? 146 : 154, top - 12],
      [156, -136],
      [140, -20],
    ],
    side,
    { angle: chamfer ? -0.95 : 0.8, edge: 1.4 },
  )
  pencil.plane(
    [
      slope[slope.length - 1],
      [chamfer ? -44 : -70, top - 22],
      [chamfer ? 146 : 154, top - 12],
      [70, top + 14],
    ],
    0,
    { edge: 1.1 },
  )
  // Rodapé
  pencil.plane(
    [
      [-160, -8],
      [-162, -46],
      [65, -38],
      [62, 0],
    ],
    1,
    { edge: 0.9 },
  )
  for (const [x, y] of [
    [-146, -24],
    [-60, -21],
    [46, -17],
  ])
    blob(pencil, round(x, y, 3, 5), 4)
  // Painel das lâmpadas
  const { x, y, w, h } = PANEL
  pencil.plane(
    [
      [x - 5, y - 7],
      [x + w + 5, y - 2],
      [x + w + 4, y + h + 6],
      [x - 6, y + h + 3],
    ],
    1,
    { edge: 1.1 },
  )
  // Mostrador
  blob(pencil, round(28, -196, 25, 10), 0, { edge: 1.2 })
  for (let tick = 0; tick < 6; tick += 1) {
    const angle = Math.PI * (0.92 + tick * 0.232)
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    pencil.line(
      [
        [28 + cos * 15, -196 + sin * 15],
        [28 + cos * 21, -196 + sin * 21],
      ],
      { weight: 0.8, loose: false },
    )
  }
  // Respiros
  for (const dx of [0, 12, 24]) {
    pencil.line(
      [
        [-76 + dx, -112],
        [-78 + dx, -64],
      ],
      { weight: 1.3 },
    )
  }
  // Placa com a etiqueta da máquina
  pencil.plane(
    [
      [-140, -108],
      [-92, -106],
      [-92, -84],
      [-141, -86],
    ],
    0,
    { edge: 0.8 },
  )
  pencil.line(
    [
      [-133, -100],
      [-101, -98],
    ],
    { weight: 0.7 },
  )
  pencil.line(
    [
      [-133, -92],
      [-112, -91],
    ],
    { weight: 0.7 },
  )
}

function drawFunnelMachine(pencil: Pencil) {
  drawSmoke(pencil, 98, -388)
  drawChimney(pencil, 98, -262, -366, 21)
  drawBody(pencil, -262, 2, true)
  // Papéis que transbordam do funil
  pencil.plane(
    [
      [-112, -330],
      [-104, -384],
      [-68, -378],
      [-72, -324],
    ],
    0,
  )
  pencil.plane(
    [
      [-76, -326],
      [-52, -372],
      [-20, -354],
      [-40, -318],
    ],
    1,
  )
  for (const y of [-368, -358, -348]) {
    pencil.line(
      [
        [-98, y],
        [-76, y + 3],
      ],
      { weight: 0.6 },
    )
  }
  pencil.plane(
    [
      [-138, -336],
      [-22, -330],
      [-54, -270],
      [-104, -273],
    ],
    0,
    { edge: 1.2 },
  )
  pencil.plane(
    [
      [-22, -330],
      [8, -344],
      [-30, -278],
      [-54, -270],
    ],
    3,
    { angle: 1 },
  )
  pencil.line(
    [
      [-141, -329],
      [-26, -322],
      [6, -336],
    ],
    { strong: true },
  )
}

function drawTowerMachine(pencil: Pencil) {
  drawSmoke(pencil, 60, -372)
  drawChimney(pencil, 58, -262, -350, 16)
  drawChimney(pencil, 108, -256, -314, 16)
  drawBody(pencil, -250, 3, false)
  pencil.plane(
    [
      [-136, -258],
      [-132, -334],
      [-46, -328],
      [-44, -250],
    ],
    0,
    { edge: 1.2 },
  )
  pencil.plane(
    [
      [-44, -250],
      [-46, -328],
      [-8, -340],
      [-6, -262],
    ],
    2,
    { angle: -0.6 },
  )
  pencil.plane(
    [
      [-142, -330],
      [-82, -396],
      [-40, -320],
    ],
    4,
    { angle: 0.4 },
  )
  pencil.plane(
    [
      [-82, -396],
      [0, -338],
      [-40, -320],
    ],
    1,
  )
  // Visor da torre
  blob(pencil, round(-90, -292, 17, 8), 2, { angle: 0.5 })
  pencil.line(
    [
      [-90, -309],
      [-90, -276],
    ],
    { weight: 0.8 },
  )
}

/** Engrenagem de dentes retos, com o eixo na origem. */
function drawGear(pencil: Pencil, radius: number, teeth: number, shade: Shade) {
  const dots = Array.from({ length: teeth }, (_, index) => {
    const at = (part: number, size: number): Dot => {
      const angle = ((index + part) / teeth) * Math.PI * 2
      return [Math.cos(angle) * size, Math.sin(angle) * size]
    }
    return [at(0, radius * 0.76), at(0.12, radius), at(0.46, radius), at(0.58, radius * 0.76)]
  }).flat()
  blob(pencil, dots, shade, { angle: 0.7, edge: 0.8 })
  blob(pencil, round(0, 0, radius * 0.36, 7), 0, { edge: 0.8 })
  blob(pencil, round(0, 0, radius * 0.12, 5), 4)
}

export const machineShapes: Record<string, Mark[]> = {
  'machine-funnel': sketch(101, drawFunnelMachine),
  'machine-tower': sketch(102, drawTowerMachine),
  /** Boca escura na lateral, com a cortina de tiras. */
  mouth: sketch(103, (pencil) => {
    pencil.plane(
      [
        [80, BELT + 28],
        [83, BELT - 74],
        [131, BELT - 86],
        [128, BELT + 16],
      ],
      4,
      { angle: 0.6 },
    )
    ;[90, 101, 112, 123].forEach((x, index) =>
      pencil.plane(
        [
          [x - 5, BELT - 74 - index * 3],
          [x + 4, BELT - 76 - index * 3],
          [x + 3, BELT - 54 - ((index * 5) % 8)],
          [x - 5, BELT - 52 - ((index * 5) % 8)],
        ],
        0,
        { edge: 0.6 },
      ),
    )
  }),
  /** Ponta da esteira, que sai de dentro da boca. */
  'belt-start': sketch(104, (pencil) => {
    pencil.plane(
      [
        [MACHINE_EXIT, BELT - 6],
        [152, BELT - 6],
        [152, BELT + 2],
        [MACHINE_EXIT - 4, BELT + 2],
      ],
      1,
      { edge: 0 },
    )
    pencil.plane(
      [
        [MACHINE_EXIT - 4, BELT + 2],
        [152, BELT + 2],
        [152, BELT + 24],
        [MACHINE_EXIT - 4, BELT + 24],
      ],
      0,
      { edge: 0 },
    )
    pencil.line(
      [
        [MACHINE_EXIT - 4, BELT + 2],
        [152, BELT + 2],
      ],
      { weight: 1.2, loose: false },
    )
    pencil.line(
      [
        [MACHINE_EXIT - 4, BELT + 24],
        [152, BELT + 24],
      ],
      { weight: 1.2, loose: false },
    )
    blob(pencil, round(120, BELT + 13, 8, 8), 3)
  }),
  'gear-big': sketch(105, (pencil) => drawGear(pencil, 35, 11, 2)),
  'gear-small': sketch(106, (pencil) => drawGear(pencil, 21, 8, 1)),
  /** Manivela: braço, eixo e punho. */
  crank: sketch(107, (pencil) => {
    pencil.plane(
      [
        [-4, 4],
        [-3, -34],
        [4, -34],
        [5, 4],
      ],
      1,
      { edge: 0.9 },
    )
    blob(pencil, round(0, 0, 9, 7), 3)
    blob(pencil, round(0, -36, 7, 7), 4)
  }),
  needle: sketch(108, (pencil) => {
    pencil.line(
      [
        [0, 3],
        [0, -17],
      ],
      { strong: true, loose: false },
    )
    blob(pencil, round(0, 0, 3, 5), 4)
  }),
  'lamp-off': sketch(109, (pencil) => blob(pencil, round(0, 0, 10, 8), 0, { edge: 0.8 })),
  lamp: sketch(110, (pencil) => blob(pencil, round(0, 0, 10, 8), 3, { orange: true, edge: 0.9 })),
}
