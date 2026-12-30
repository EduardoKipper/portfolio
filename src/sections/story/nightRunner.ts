import { sketch, type Dot } from './pencil'

/*
 * Partes do arqueiro em fuga, de perfil: 100 unidades de altura, com o chão em y = 0. Ele aparece
 * pequeno, no alto do morro, então o traço é grosso e os planos são poucos.
 */

const WIDTH = 3

/** Coxa, com a origem no quadril. */
export const thigh = sketch(
  131,
  (pencil) =>
    pencil.plane(
      [
        [-7, -4],
        [7, -4],
        [6, 14],
        [4, 25],
        [-4, 25],
        [-6, 12],
      ],
      2,
      { angle: 1.3 },
    ),
  WIDTH,
)

/** Canela e bota, com a origem no joelho. */
export const shin = sketch(
  132,
  (pencil) => {
    pencil.plane(
      [
        [-5, -1],
        [5, -1],
        [4, 16],
        [-4, 17],
      ],
      0,
    )
    pencil.plane(
      [
        [-4, 15],
        [4, 14],
        [12, 20],
        [12, 24],
        [-4, 24],
      ],
      4,
    )
  },
  WIDTH,
)

export const cloak = sketch(
  133,
  (pencil) => {
    pencil.plane(
      [
        [2, 0],
        [-14, 6],
        [-26, 24],
        [-42, 40],
        [-58, 43],
        [-40, 48],
        [-14, 30],
        [0, 16],
      ],
      2,
      { angle: 2.4 },
    )
    pencil.plane(
      [
        [0, 16],
        [-14, 30],
        [-40, 48],
        [-54, 57],
        [-34, 58],
        [-14, 44],
        [3, 18],
      ],
      3,
      { angle: 2.2 },
    )
  },
  WIDTH,
)

export const trunk = sketch(
  134,
  (pencil) => {
    pencil.plane(
      [
        [2, -77],
        [14, -82],
        [10, -56],
        [4, -32],
        [-9, -32],
        [-12, -40],
        [-8, -60],
      ],
      2,
      { angle: 1.2 },
    )
    pencil.plane(
      [
        [14, -82],
        [27, -74],
        [24, -58],
        [16, -46],
        [12, -33],
        [4, -32],
        [10, -56],
      ],
      0,
    )
    pencil.line(
      [
        [-10, -44],
        [15, -47],
      ],
      { strong: true, weight: 1.3 },
    )
  },
  WIDTH,
)

export const hood = sketch(
  135,
  (pencil) => {
    pencil.plane(
      [
        [20, -103],
        [8, -99],
        [-3, -90],
        [7, -88],
        [5, -76],
        [16, -73],
        [18, -88],
      ],
      2,
      { angle: 0.9 },
    )
    pencil.plane(
      [
        [20, -103],
        [31, -101],
        [37, -95],
        [26, -94],
        [23, -84],
        [28, -76],
        [16, -73],
        [18, -88],
      ],
      0,
    )
    pencil.plane(
      [
        [26, -94],
        [37, -95],
        [35, -89],
        [24, -87],
      ],
      4,
    )
    pencil.plane(
      [
        [24, -87],
        [35, -89],
        [36, -86],
        [32, -79],
        [27, -77],
      ],
      0,
    )
  },
  WIDTH,
)

/** Braço dobrado, com a origem no ombro: a mão termina no segundo ponto da linha. */
const arm = (seed: number, elbow: Dot, hand: Dot) =>
  sketch(
    seed,
    (pencil) => {
      const plane = ([ax, ay]: Dot, [bx, by]: Dot, half: number) => {
        const long = Math.hypot(bx - ax, by - ay)
        const [nx, ny] = [(-(by - ay) / long) * half, ((bx - ax) / long) * half]
        pencil.plane(
          [
            [ax + nx, ay + ny],
            [bx + nx, by + ny],
            [bx - nx, by - ny],
            [ax - nx, ay - ny],
          ],
          1,
        )
      }
      plane([0, 0], elbow, 4)
      plane(elbow, hand, 3.4)
    },
    WIDTH,
  )

export const farArm = arm(136, [7, 14], [21, 11])
export const nearArm = arm(137, [6, 21], [-3, 41])
