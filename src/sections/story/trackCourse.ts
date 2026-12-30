/*
 * Geometria da pista. O traçado é escrito como as notas de um navegador de rali: "120" é uma reta,
 * "E98/82" é uma curva à esquerda de 98 graus com raio 82 e "D", à direita. Dele saem as bordas, as
 * zebras, a linha de corrida e a volta do carro. Coordenadas da tela (y para baixo).
 */

export interface Point {
  x: number
  y: number
}

export interface Pose extends Point {
  /** Em radianos: 0 aponta para a direita da tela e cresce no sentido horário. */
  heading: number
}

export interface Circuit {
  width: number
  height: number
  /** Largura do asfalto entre as linhas brancas: quase três carros. */
  road: number
  /** Comprimento do carro. */
  car: number
  /** Linha de chegada, no eixo da pista. A reta principal corre para a direita da tela. */
  line: Point
  sectors: readonly string[]
  /** Árvores em volta, longe de onde o carro escapa. */
  trees: readonly Point[]
}

/*
 * O mesmo autódromo em três proporções: `wide` e `tall` abraçam o texto (a segunda em telas mais
 * estreitas, onde ele ocupa mais altura) e `compact` fica embaixo dele. Corre no sentido
 * anti-horário e tem um "S" no fim da reta, como Interlagos. Por fora, sobra espaço para a área de
 * escape: um carro inteiro cabe parado entre o asfalto e a borda do desenho.
 */
export const circuits = {
  compact: {
    width: 760,
    height: 700,
    road: 70,
    car: 62,
    line: { x: 300, y: 607 },
    sectors: [
      '162.41', // reta principal
      'E94/68 8 D84/54', // S
      'E84/112.32 80 E26/300 E60/110', // subida
      '191.1 E20/240 60', // reta oposta
      'E148/70 115.76', // descida
      'D168/60 110', // cotovelo
      'E180/104 103', // última curva e a volta à reta
    ],
    trees: [
      { x: 40, y: 62 },
      { x: 76, y: 40 },
      { x: 725, y: 52 },
      { x: 362, y: 676 },
      { x: 398, y: 684 },
    ],
  },
  tall: {
    width: 1600,
    height: 1150,
    road: 72,
    car: 66,
    line: { x: 600, y: 1057 },
    sectors: [
      '626.04',
      'E100/88 24 D88/68',
      'E68/116 274.19 E30/520 E70/190',
      '520 E13/420 60 D26/300 70 E13/420 113.51',
      'E102/120 204.19 E74/104 350',
      'D170/82 290',
      'E174/160 287.14',
    ],
    trees: [
      { x: 24, y: 652 },
      { x: 68, y: 640 },
      { x: 340, y: 24 },
      { x: 384, y: 18 },
      { x: 560, y: 42 },
      { x: 604, y: 26 },
      { x: 1000, y: 22 },
      { x: 700, y: 1126 },
      { x: 1050, y: 1124 },
      { x: 1094, y: 1131 },
    ],
  },
  wide: {
    width: 1600,
    height: 900,
    road: 72,
    car: 66,
    line: { x: 560, y: 807 },
    sectors: [
      '727.16',
      'E98/82 12 D84/64',
      'E70/100 142.1 E28/420 E68/170',
      '520 E13/420 60 D26/300 70 E13/420 151.2',
      'E94/104 113.85 E82/88 380',
      'D172/70 310',
      'E176/110 299.66',
    ],
    trees: [
      { x: 22, y: 500 },
      { x: 64, y: 508 },
      { x: 292, y: 24 },
      { x: 334, y: 18 },
      { x: 560, y: 42 },
      { x: 604, y: 26 },
      { x: 1010, y: 22 },
      { x: 1576, y: 330 },
      { x: 660, y: 876 },
      { x: 1010, y: 874 },
      { x: 1054, y: 881 },
    ],
  },
} satisfies Record<string, Circuit>

export type CircuitName = keyof typeof circuits

/** Trecho da pista: reta (raio 0) ou arco. O raio é positivo quando a curva é à direita. */
interface Leg {
  from: Pose
  /** Distância da linha de chegada até o começo do trecho. */
  at: number
  length: number
  radius: number
}

export interface Course {
  legs: Leg[]
  length: number
}

/** Uma casa decimal: é o que basta no desenho. */
export const round = (value: number) => Math.round(value * 10) / 10

function readNote(note: string) {
  const [, side, amount, radius] = /^([ED]?)([\d.]+)\/?([\d.]*)$/.exec(note)!
  if (!side) return { length: Number(amount), radius: 0 }
  const arc = Number(radius)
  return {
    length: (Number(amount) * Math.PI * arc) / 180,
    radius: side === 'E' ? -arc : arc,
  }
}

/** O mesmo rumo, mais adiante em linha reta (ou para trás, se negativo). */
export function ahead({ x, y, heading }: Pose, distance: number): Pose {
  return { x: x + distance * Math.cos(heading), y: y + distance * Math.sin(heading), heading }
}

function along({ from, radius }: Leg, distance: number): Pose {
  if (!radius) return ahead(from, distance)
  const { x, y, heading } = from
  const turned = heading + distance / radius
  return {
    x: x + radius * (Math.sin(turned) - Math.sin(heading)),
    y: y - radius * (Math.cos(turned) - Math.cos(heading)),
    heading: turned,
  }
}

export function layCourse({ line, sectors }: Circuit): Course {
  const legs: Leg[] = []
  let from: Pose = { ...line, heading: 0 }
  let at = 0
  for (const note of sectors.join(' ').split(' ')) {
    const leg = { from, at, ...readNote(note) }
    legs.push(leg)
    from = along(leg, leg.length)
    at += leg.length
  }
  return { legs, length: at }
}

/** Ponto e direção do eixo da pista a essa distância da linha de chegada. */
export function courseAt({ legs, length }: Course, distance: number): Pose {
  const inLap = ((distance % length) + length) % length
  const leg = legs.findLast(({ at }) => at <= inLap)!
  return along(leg, inLap - leg.at)
}

/** Desloca um ponto para a direita (ou para a esquerda, se negativo) de quem anda na pista. */
export function toTheRight({ x, y, heading }: Pose, offset: number): Point {
  return { x: x - offset * Math.sin(heading), y: y + offset * Math.cos(heading) }
}

/** Maior quina de uma curva: a mão a faz em retas curtas. */
const BEND = (22 * Math.PI) / 180

/** Quinas de uma linha paralela ao eixo, com `offset` à direita, entre duas distâncias da chegada. */
export function cornersAlong(course: Course, start: number, end: number, offset = 0): Point[] {
  const stops = [start]
  // Um caminho que passa da linha de chegada continua na volta seguinte.
  for (const lap of [0, course.length]) {
    for (const { at, length, radius } of course.legs) {
      const [from, to] = [Math.max(start, at + lap), Math.min(end, at + lap + length)]
      if (to - from < 0.01) continue
      const parts = radius ? Math.ceil((to - from) / Math.abs(radius) / BEND) : 1
      for (let part = 1; part <= parts; part += 1) stops.push(from + ((to - from) * part) / parts)
    }
  }
  return stops.map((stop) => toTheRight(courseAt(course, stop), offset))
}

/** Distância entre os lugares da arquibancada, e quantas fileiras ela tem. */
export const SEAT = 9.6
const ROWS = 5

interface Row {
  /** Distância do eixo da pista, para a direita. */
  offset: number
  seats: Point[]
}

/** Arquibancada por fora do "S", atrás da área de escape, com as fileiras acompanhando a curva. */
export function grandstand(
  course: Course,
  road: number,
): { from: number; to: number; rows: Row[] } {
  const [, turn] = course.legs
  const [from, to] = [turn.at + turn.length * 0.5, turn.at + turn.length]
  const rows = Array.from({ length: ROWS }, (_, index) => {
    const offset = road / 2 + 70 + index * SEAT
    /** Quanto cada lugar avança no eixo: por fora da curva, a fileira é mais longa. */
    const step = (SEAT * Math.abs(turn.radius)) / Math.abs(turn.radius - offset)
    const seats = Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, seat) =>
      toTheRight(courseAt(course, from + seat * step), offset),
    )
    return { offset, seats }
  })
  return { from, to, rows }
}
