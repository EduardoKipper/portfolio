/* A flechada no pneu: por onde o carro derrapa, onde ele para e por onde volta à linha de corrida. */
import { ahead, courseAt, toTheRight, type Point, type Pose } from './trackCourse'
import { pointOn, poseOn, stationOf, WHEELBASE, type Plan } from './trackLap'

const DEGREE = Math.PI / 180

/** Largura do carro em relação ao comprimento. */
const GIRTH = 0.41

/** Duração da derrapagem, em segundos. */
export const SKID_TIME = 1.3

/** Ele para com o bico um pouco virado para a pista, pronto para voltar. */
const NOSE_IN = 16 * DEGREE

const gap = (from: Point, to: Point) => Math.hypot(to.x - from.x, to.y - from.y)
const isFar = (from: Point, to: Point, distance: number) =>
  (to.x - from.x) ** 2 + (to.y - from.y) ** 2 > distance ** 2
const bearing = (from: Point, to: Point) => Math.atan2(to.y - from.y, to.x - from.x)

/** Menor giro que leva de uma direção à outra, entre -π e π. Positivo é para a direita. */
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

/** Os quatro cantos do carro. */
export function cornersOf(pose: Pose, car: number): Point[] {
  return [1, -1].flatMap((end) =>
    [1, -1].map((side) => toTheRight(ahead(pose, (end * car) / 2), (side * car * GIRTH) / 2)),
  )
}

/** Curva suave de uma posição a outra, que sai e chega nas direções delas. */
function curve(from: Pose, to: Pose, steps = 40): Point[] {
  const angle = Math.max(Math.abs(turn(from.heading, to.heading)), 0.01)
  // Com esse puxão, a curva entre duas direções quaisquer fica quase um arco de círculo.
  const pull = (gap(from, to) * 2 * Math.tan(angle / 4)) / (3 * Math.sin(angle / 2))
  const [out, into] = [ahead(from, pull), ahead(to, -pull)]
  return Array.from({ length: steps + 1 }, (_, step) => {
    const t = step / steps
    const [a, b, c, d] = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]
    return {
      x: a * from.x + b * out.x + c * into.x + d * to.x,
      y: a * from.y + b * out.y + c * into.y + d * to.y,
    }
  })
}

/** Caminho por uma lista de pontos, medido pela distância percorrida. */
function route(points: Point[]) {
  const marks = [0]
  points.slice(1).forEach((point, index) => marks.push(marks[index] + gap(points[index], point)))
  return {
    length: marks[marks.length - 1],
    at(distance: number): Point {
      const found = marks.findIndex((mark, index) => index > 0 && mark >= distance)
      const next = found < 0 ? marks.length - 1 : found
      const [from, to] = [points[next - 1], points[next]]
      const share = (distance - marks[next - 1]) / (marks[next] - marks[next - 1] || 1)
      return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share }
    },
  }
}

/** Raio da curva mais fechada de um caminho. */
function tightest(points: Point[]): number {
  let radius = Infinity
  for (let i = 2; i < points.length; i += 1) {
    const [a, b, c] = [points[i - 2], points[i - 1], points[i]]
    const bent = Math.abs(turn(bearing(a, b), bearing(b, c)))
    radius = Math.min(radius, gap(b, c) / (bent || 1e-9))
  }
  return radius
}

/** Se o carro cabe parado ali: inteiro no desenho, fora do asfalto e longe da arquibancada e das árvores. */
function fits({ circuit, axis, crowd, trees }: Plan, pose: Pose): boolean {
  const { width, height, road, car } = circuit
  return cornersOf(pose, car).every(
    (corner) =>
      Math.min(corner.x, corner.y, width - corner.x, height - corner.y) > 5 &&
      axis.every((point) => isFar(point, corner, road / 2 + 2.5)) &&
      crowd.every((seat) => isFar(seat, corner, 13)) &&
      trees.every((tree) => isFar(tree, corner, 28)),
  )
}

/** Onde ele para: na área de escape, à direita da pista, perto de onde a derrapagem o levaria. */
function restingPlace(plan: Plan, from: Pose, distance: number, speed: number): Pose {
  const { circuit, course, line } = plan
  const station = stationOf(line, course, distance)
  const reach = 70 + speed * 0.19
  const spots: { pose: Pose; cost: number }[] = []
  for (let advance = 30; advance <= 520; advance += 10) {
    const beside = courseAt(course, station + advance)
    const { heading } = courseAt(course, station + advance + 2 * circuit.car)
    // Quanto a pista fecha para a direita logo adiante: por dentro do cotovelo não dá para sair.
    const closing = turn(beside.heading, heading) / DEGREE
    for (let aside = 26; aside <= 98; aside += 6) {
      const spot = toTheRight(beside, circuit.road / 2 + aside)
      const away = gap(from, spot)
      // Quanto ele se desvia para a direita: pouco, porque a velocidade o leva para a frente.
      const veer = turn(from.heading, bearing(from, spot)) / DEGREE
      const cost =
        Math.max((reach - away) / 60, (away - reach) / 25) +
        Math.max(0, veer - 16) / 9 +
        Math.max(0, 8 - veer) / 4 +
        (veer < 2 ? 20 : 0) +
        Math.max(0, closing - 60) / 15 +
        aside / 40
      spots.push({ pose: { ...spot, heading: beside.heading - NOSE_IN }, cost })
    }
  }
  spots.sort((a, b) => a.cost - b.cost)
  return (spots.find(({ pose }) => fits(plan, pose)) ?? spots[0]).pose
}

/** O baque da flecha tira velocidade: a derrapagem começa, no máximo, neste ritmo (veja `slowDown`). */
const FASTEST_ENTRY = 4.4

/** Parte do caminho já feita: começa na velocidade em que o carro vinha e termina parada. */
function slowDown(time: number, entry: number): number {
  if (entry >= 3) return 1 - (1 - time) ** entry
  return entry * time * (1 - time) ** 2 + time * time * (3 - 2 * time)
}

/**
 * A derrapagem, de onde o carro está até a área de escape: a traseira solta, ele roda para a direita
 * e escorrega na direção em que ia.
 */
export function createSkid(plan: Plan, from: Pose, distance: number, speed: number) {
  const { circuit, axis } = plan
  const rest = restingPlace(plan, from, distance, speed)
  const heading = bearing(ahead(from, gap(from, rest) * 0.3), rest)
  const path = route(curve(from, { ...rest, heading }))
  const entry = Math.min((speed * SKID_TIME) / path.length, FASTEST_ENTRY)
  const marks = Array.from({ length: Math.ceil(path.length / 6) }, (_, index) => index * 6)
  let spin = turn(from.heading, rest.heading)
  if (spin < 80 * DEGREE) spin += 2 * Math.PI
  /** Distância escorregada até esse instante. */
  const traveled = (seconds: number) =>
    path.length * slowDown(Math.min(seconds / SKID_TIME, 1), entry)
  // O atrito freia as duas coisas juntas: ele para de rodar quando para de escorregar.
  const poseAfter = (distance: number): Pose => ({
    ...path.at(distance),
    heading: from.heading + spin * (distance / path.length) ** 1.5,
  })
  const isOff = (point: Point) => axis.every((mark) => isFar(mark, point, circuit.road / 2))
  return {
    rest,
    traveled,
    poseAfter,
    at: (seconds: number) => poseAfter(traveled(seconds)),
    /** Distância em que ele sai do asfalto. */
    gravelAt: marks.find((distance) => isOff(path.at(distance))) ?? path.length,
  }
}

export type Skid = ReturnType<typeof createSkid>

/** A volta à pista: sai de frente, de onde parou, e alcança a linha de corrida mais adiante. */
export function createDetour({ circuit, line }: Plan, rest: Pose, distance: number) {
  const axle = (circuit.car * WHEELBASE) / 2
  const front = ahead(rest, axle)
  let best = { goal: 0, points: [] as Point[], cost: Infinity }
  for (let goal = distance; goal < distance + 800; goal += 10) {
    const points = curve(front, poseOn(line, goal, 4))
    const cost = Math.abs(route(points).length - 210) + 6 * Math.max(0, 90 - tightest(points))
    if (cost < best.cost) best = { goal, points, cost }
  }
  // O caminho começa no eixo de trás: as rodas de trás passam por onde as da frente passaram.
  const path = route([ahead(rest, -axle), ...best.points])
  const start = best.goal - path.length + axle
  const wheel = (at: number) =>
    at < best.goal ? path.at(at - best.goal + path.length) : pointOn(line, at)
  return {
    start,
    end: best.goal + axle,
    /** Vale entre `start` e `end`, nas mesmas distâncias da volta. */
    poseAt(at: number): Pose {
      const [rear, nose] = [wheel(at - axle), wheel(at + axle)]
      return {
        x: (rear.x + nose.x) / 2,
        y: (rear.y + nose.y) / 2,
        heading: bearing(rear, nose),
      }
    },
  }
}

export type Detour = ReturnType<typeof createDetour>
