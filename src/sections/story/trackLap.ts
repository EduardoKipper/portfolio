/* A volta do carro: por onde ele passa (a linha de corrida) e a que velocidade. */
import {
  circuits,
  courseAt,
  grandstand,
  layCourse,
  toTheRight,
  type Circuit,
  type CircuitName,
  type Course,
  type Point,
  type Pose,
} from './trackCourse'

const SAMPLES = 240

/** Distância entre os eixos, em relação ao comprimento do carro. */
export const WHEELBASE = 0.63
/** Do meio do carro ao meio de um pneu de trás, também em relação ao comprimento. */
export const TREAD = 0.145

export interface RacingLine {
  x: number[]
  y: number[]
  /** Distância percorrida até cada ponto; o item a mais, no fim, é a volta completa. */
  at: number[]
  length: number
  /** Velocidade máxima em cada ponto, já contando a freada para as curvas seguintes. */
  limits: number[]
}

/*
 * Velocidade em voltas por segundo e aceleração em voltas por segundo ao quadrado: assim a volta
 * dura quase o mesmo em qualquer traçado.
 */
const TOP_SPEED = 0.64
const GRIP = 0.72
const THRUST = 1
/** Para sair da brita, ele acelera com cuidado. */
const GENTLE_THRUST = 0.16
const BRAKES = 1.9
/** Para estacionar na linha, o carro freia com menos força do que nas curvas. */
const PARKING_BRAKES = 1.1

const wrap = (index: number) => (index + SAMPLES) % SAMPLES

/**
 * Trajetória menos curva que cabe na pista: abre na entrada, encosta por dentro e abre na saída.
 * Cada ponto anda de lado até suavizar o caminho entre os vizinhos, dos mais distantes aos mais
 * próximos.
 */
export function racingLine(course: Course, { road, car }: Circuit): RacingLine {
  /** Quanto o centro do carro pode sair do eixo sem que as rodas passem da linha branca. */
  const reach = road / 2 - car * 0.21
  /** Em volta da linha de chegada (índice 0), ele fica na fila da direita do grid. */
  const pole = road * 0.25
  const parked = Math.ceil((car * 1.5 * SAMPLES) / course.length)

  const axis = Array.from({ length: SAMPLES }, (_, i) =>
    courseAt(course, (i * course.length) / SAMPLES),
  )
  const start = axis.map((pose) => toTheRight(pose, pole))
  const x = start.map((point) => point.x)
  const y = start.map((point) => point.y)
  const sideX = axis.map(({ heading }) => -Math.sin(heading))
  const sideY = axis.map(({ heading }) => Math.cos(heading))

  for (const step of [8, 4, 2, 1]) {
    for (let pass = 0; pass < 12; pass += 1) {
      for (let i = 2; i < SAMPLES - parked; i += 1) {
        const a = wrap(i - 2 * step)
        const b = wrap(i - step)
        const c = wrap(i + step)
        const d = wrap(i + 2 * step)
        // Para onde o ponto iria se a curva mudasse o mínimo possível entre os vizinhos.
        const smoothX = (4 * (x[b] + x[c]) - x[a] - x[d]) / 6 - axis[i].x
        const smoothY = (4 * (y[b] + y[c]) - y[a] - y[d]) / 6 - axis[i].y
        const offset = smoothX * sideX[i] + smoothY * sideY[i]
        const allowed = Math.min(reach, Math.max(-reach, offset))
        x[i] = axis[i].x + allowed * sideX[i]
        y[i] = axis[i].y + allowed * sideY[i]
      }
    }
  }

  const at = [0]
  for (let i = 0; i < SAMPLES; i += 1) {
    const next = wrap(i + 1)
    at.push(at[i] + Math.hypot(x[next] - x[i], y[next] - y[i]))
  }
  return { x, y, at, length: at[SAMPLES], limits: speedLimits(x, y, at) }
}

function speedLimits(x: number[], y: number[], at: number[]): number[] {
  const length = at[SAMPLES]
  const limits = x.map((_, i) => {
    // Curvatura do círculo que passa pelo ponto e por dois vizinhos.
    const [a, b] = [wrap(i - 2), wrap(i + 2)]
    const [inX, inY, outX, outY] = [x[i] - x[a], y[i] - y[a], x[b] - x[i], y[b] - y[i]]
    const cross = Math.abs(inX * outY - inY * outX)
    const sides =
      Math.hypot(inX, inY) * Math.hypot(outX, outY) * Math.hypot(x[b] - x[a], y[b] - y[a])
    const radius = sides / (2 * cross || 1e-9)
    return Math.min(TOP_SPEED, Math.sqrt((GRIP * radius) / length))
  })
  // De trás para a frente: chegar em cada ponto já na velocidade que o próximo permite.
  for (let i = 2 * SAMPLES - 1; i >= 0; i -= 1) {
    const here = wrap(i)
    const gap = (at[here + 1] - at[here]) / length
    const next = limits[wrap(here + 1)]
    limits[here] = Math.min(limits[here], Math.sqrt(next * next + 2 * BRAKES * gap))
  }
  return limits
}

/** Índice do ponto anterior a essa distância e a fração do caminho até o seguinte. */
function locate({ at, length }: RacingLine, distance: number): [index: number, fraction: number] {
  const inLap = ((distance % length) + length) % length
  // Os pontos ficam a distâncias parecidas: o palpite já cai perto do certo.
  let index = Math.min(Math.floor((inLap / length) * SAMPLES), SAMPLES - 1)
  while (at[index] > inLap) index -= 1
  while (index < SAMPLES - 1 && at[index + 1] <= inLap) index += 1
  return [index, (inLap - at[index]) / (at[index + 1] - at[index])]
}

/** Curva suave (Catmull-Rom) que passa pelos valores e liga o segundo ao terceiro. */
function spline(values: number[], index: number, t: number): number {
  const [a, b, c, d] = [index - 1, index, index + 1, index + 2].map((i) => values[wrap(i)])
  return b + (t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))) / 2
}

export function pointOn(line: RacingLine, distance: number): Point {
  const [index, t] = locate(line, distance)
  return { x: spline(line.x, index, t), y: spline(line.y, index, t) }
}

/** O carro fica apoiado nos dois eixos: é a linha entre eles que dá a direção, como de verdade. */
export function poseOn(line: RacingLine, distance: number, wheelbase: number): Pose {
  const rear = pointOn(line, distance - wheelbase / 2)
  const front = pointOn(line, distance + wheelbase / 2)
  return {
    x: (rear.x + front.x) / 2,
    y: (rear.y + front.y) / 2,
    heading: Math.atan2(front.y - rear.y, front.x - rear.x),
  }
}

/** Distância da linha de chegada, medida no eixo da pista, em que o carro está nessa altura da volta. */
export function stationOf(line: RacingLine, course: Course, distance: number): number {
  const [index, fraction] = locate(line, distance)
  return ((index + fraction) / SAMPLES) * course.length
}

/** Tudo o que se calcula uma vez só para cada circuito. */
export interface Plan {
  circuit: Circuit
  course: Course
  /** Pontos do eixo da pista, bem próximos um do outro. */
  axis: Point[]
  /** Os lugares da arquibancada. */
  crowd: Point[]
  /** Copas das árvores, onde ele também não para. */
  trees: readonly Point[]
  line: RacingLine
  /** Lugar e direção do carro a essa distância da linha de chegada. */
  poseAt: (distance: number) => Pose
  /** Onde ele espera, atrás da linha. */
  start: number
}

const plans = new Map<CircuitName, Plan>()

export function planOf(name: CircuitName): Plan {
  const known = plans.get(name)
  if (known) return known
  const circuit: Circuit = circuits[name]
  const course = layCourse(circuit)
  const line = racingLine(course, circuit)
  const plan = {
    circuit,
    course,
    axis: Array.from({ length: Math.ceil(course.length / 8) }, (_, i) => courseAt(course, i * 8)),
    crowd: grandstand(course, circuit.road).rows.flatMap(({ seats }) => seats),
    trees: circuit.trees,
    line,
    poseAt: (distance: number) => poseOn(line, distance, circuit.car * WHEELBASE),
    start: -(circuit.car / 2 + 14),
  }
  plans.set(name, plan)
  return plan
}

/** Passo da simulação, em segundos. */
const TICK = 1 / 240

/**
 * Carro parado em `start`, que dá as voltas pedidas e para no mesmo lugar. Guarda por onde andou nos
 * últimos `memory` segundos, para o rastro.
 */
export function createLap(line: RacingLine, start: number, memory = 0) {
  /** Voltas pedidas e voltas dadas (com a fração da atual), desde a primeira largada. */
  let asked = 0
  let done = 0
  /** Em voltas por segundo. */
  let speed = 0
  let braking = false
  /** Até onde ele acelera com cuidado, de volta à pista. */
  let gentleUntil = -Infinity
  /** Distância percorrida ao fim de cada passo, do mais novo ao mais antigo. */
  const past = Array.from({ length: Math.ceil(memory / TICK) + 2 }, () => start)
  /** Quanto o último passo está adiante do relógio: menos de um passo. */
  let ahead = 0

  function tick() {
    const [index] = locate(line, past[0])
    // Com outra volta pedida, a parada fica longe e ele passa direto pela linha.
    const parking = Math.sqrt(2 * PARKING_BRAKES * (asked - done))
    const target = Math.min(line.limits[index], parking)
    braking = speed > target
    const thrust = past[0] < gentleUntil ? GENTLE_THRUST : THRUST
    speed = Math.min(speed + thrust * TICK, target)
    done = Math.min(done + speed * TICK, asked)
    past.pop()
    past.unshift(start + done * line.length)
  }

  return {
    /** Pede mais uma volta; no máximo uma além da que está em curso. */
    request() {
      asked = Math.min(asked + 1, Math.floor(done) + 2)
    },
    /**
     * Recomeça a andar, do zero, nessa distância da linha, e termina a volta. Se só alcançar a linha
     * de corrida depois da vaga, dá mais uma para estacionar nela.
     */
    rejoin(distance: number, onLineAt: number) {
      speed = 0
      ahead = 0
      done = (distance - start) / line.length
      asked = Math.max(asked, Math.ceil((onLineAt - start) / line.length))
      gentleUntil = onLineAt
      past.fill(distance)
    },
    advance(seconds: number) {
      for (ahead -= seconds; ahead < 0; ahead += TICK) tick()
    },
    get running() {
      return done < asked
    },
    get braking() {
      return braking
    },
    /** Velocidade, por segundo. */
    get speed() {
      return speed * line.length
    },
    /** Distância em que o carro está, ou em que estava há alguns segundos. */
    distance(secondsAgo = 0) {
      const steps = (ahead + secondsAgo) / TICK
      const index = Math.floor(steps)
      const older = past[index + 1] ?? past[index]
      return past[index] + (steps - index) * (older - past[index])
    },
  }
}
