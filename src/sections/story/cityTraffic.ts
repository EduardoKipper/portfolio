import {
  EXIT_LANE,
  LENGTH,
  WIDE_TOWER,
  SECOND_EXIT,
  WAY_OUT,
  cars,
  lane,
  lanes,
  poseAt,
  type Car,
  type Pose,
  type Spot,
  type Stretch,
} from './cityPlan'
import { SCALE, VIEW, project } from './cityView'

/*
 * O trânsito depois de uma flechada, sem DOM: quem arranca, quando e por onde. A rota de cada carro
 * é contada em distância até o começo da fila, positiva para trás e negativa para a frente. Medidas
 * em unidades do mundo e tempos em segundos.
 */

/** Como um carro aparece agora: parado no lugar dele na fila, fora da cena ou andando. */
export type Look = 'parked' | 'gone' | (Pose & { braking: boolean })

/* ---- Rotas ---- */

const lastOf = <T>(list: T[]): T => list[list.length - 1]

/** Trechos que terminam a `to` de distância. */
const endingAt = (to: number, spots: Spot[]) => lane(spots, to - lastOf(lane(spots)).to)

const TURN_OUT = { radius: 0.45, steps: 6 } as const

/** Curva da rua do bairro para a segunda saída, da frente para trás. */
const turnOut = Array.from({ length: TURN_OUT.steps + 1 }, (_, step): Spot => {
  const angle = (step / TURN_OUT.steps) * (Math.PI / 2)
  return [
    EXIT_LANE + TURN_OUT.radius * (1 - Math.sin(angle)),
    WAY_OUT + TURN_OUT.radius * (1 - Math.cos(angle)),
  ]
})

/** Trecho da rodovia que termina na esquina do bairro. */
const corner = lastOf(lanes.exit)

/** Sobe pela rua do bairro e vai embora pela segunda saída. */
const throughTown = [
  ...endingAt(0, [[12, WAY_OUT], ...turnOut, [lanes.exit[0].x, lanes.exit[0].y]]),
  ...lanes.exit,
]

/** O espertinho consegue entrar na fila e passa pelo bairro com os outros. */
const cutIn = lane(
  [
    [corner.x, corner.y],
    [1.42, 0.51],
    [1.8, 0.615],
    [lanes.fast[0].x, lanes.fast[0].y],
  ],
  corner.from,
)
/** Distância, na fila da direita, do ponto em que a faixa da esquerda começa. */
const CUT_IN = lastOf(cutIn).to

const cuttingIn = [
  ...throughTown.filter(({ to }) => to <= corner.from),
  ...cutIn,
  ...lanes.fast.map((stretch) => ({
    ...stretch,
    from: stretch.from + CUT_IN,
    to: stretch.to + CUT_IN,
  })),
]

/** Segue reto pela rodovia, a partir de um trecho dela. */
const straightOn = ({ x, y, from }: Stretch) =>
  lane(
    [
      [-20, y],
      [60, y],
    ],
    from - x - 20,
  )

function routeOf({ lane: name, through }: Car): Stretch[] {
  if (name === 'exit') return through ? throughTown : straightOn(corner)
  if (name === 'fast') return through ? cuttingIn : straightOn(lastOf(lanes.fast))
  return lanes[name]
}

const turnTo = (from: number, to: number) => ((to - from + 540) % 360) - 180

/** Metade do trecho em que a direção vira aos poucos de um segmento da rota para o próximo. */
const EASE = 0.12

function poseOn(route: Stretch[], distance: number): Pose {
  const pose = poseAt(route, distance)
  const swing = route.reduce((sum, { from, to, heading }) => {
    const shared = Math.min(to, distance + EASE) - Math.max(from, distance - EASE)
    return shared > 0 ? sum + shared * turnTo(pose.heading, heading) : sum
  }, 0)
  return { ...pose, heading: pose.heading + swing / (2 * EASE) }
}

/* ---- Carros ---- */

interface Runner {
  car: Car
  route: Stretch[]
  /** Distância em que ele fica parado na fila. */
  home: number
  /** Diferença entre o desenho parado e a rota; some nos primeiros metros. */
  offset: Pose
  /** Quem vai na frente, até sair do caminho dele; `shift` acerta as contas entre duas rotas. */
  leader?: { runner: Runner; shift: number; until: number }
  distance: number
  speed: number
  /** Quando arrancou. */
  startedAt?: number
  isGone: boolean
}

function createRunner(car: Car): Runner {
  const route = routeOf(car)
  const home = route === cuttingIn ? car.stop + CUT_IN : car.stop
  const parked = poseAt(lanes[car.lane], car.stop)
  const ideal = poseOn(route, home)
  const offset = {
    x: parked.x - ideal.x,
    y: parked.y - ideal.y,
    heading: turnTo(ideal.heading, parked.heading),
  }
  return { car, route, home, offset, distance: home, speed: 0, isGone: false }
}

/** Distância em que o desenho parado vira o desenho na rota. */
const SETTLE = 0.6

function poseOf({ route, distance, home, offset }: Runner): Pose {
  const { x, y, heading } = poseOn(route, distance)
  const left = Math.max(0, 1 - Math.abs(distance - home) / SETTLE)
  const weight = left * left * (3 - 2 * left)
  return {
    x: x + weight * offset.x,
    y: y + weight * offset.y,
    heading: heading + weight * offset.heading,
  }
}

const halfOf = ({ car }: Runner) => LENGTH[car.model] / 2

/** Se alguma parte do carro aparece, com alguma folga: a ponte some atrás do prédio largo. */
function isInView(runner: Runner) {
  const { x, y } = poseOf(runner)
  const [at] = project(x, y)
  const margin = SCALE * (halfOf(runner) + 0.3)
  const isOnBridge = y < SECOND_EXIT.y1
  const edge = isOnBridge ? WIDE_TOWER.at - WIDE_TOWER.left : VIEW.w
  return at > -margin && at < edge + margin
}

/* ---- Saída: cada um arranca um instante depois do da frente ---- */

/** Tempo para a flecha cravar e a rua nova aparecer. */
const START = 0.42
const REACTION = 0.11
const ACCELERATION = 6.8
const BRAKING = 14
/** Menor folga até o da frente e o tempo que o separa dele em movimento. */
const GAP = 0.13
const HEADWAY = 0.09
const HURRY = 1.8
const TOP_SPEED = { street: 7.5, highway: 10 } as const
/** Curvas: do fim para o começo, com a velocidade em que dá para fazê-las. */
const curves = [
  { from: 2.7, to: corner.from, speed: 4.6 },
  { from: -0.95, to: -0.1, speed: 4.6 },
]

function speedLimit({ car, distance }: Runner): number {
  if (!car.through) return TOP_SPEED.highway
  return curves.reduce((limit, { from, to, speed }) => {
    if (distance < from) return limit
    return Math.min(limit, Math.sqrt(speed ** 2 + 2 * BRAKING * Math.max(0, distance - to)))
  }, TOP_SPEED.street as number)
}

/** Velocidade que ainda deixa folga até o carro da frente. */
function followLimit(runner: Runner): number {
  const { leader, distance } = runner
  if (!leader || leader.runner.isGone || leader.runner.distance < leader.until) return Infinity
  const gap =
    distance - (leader.runner.distance - leader.shift) - halfOf(runner) - halfOf(leader.runner)
  return Math.max(0, (gap - GAP) / HEADWAY)
}

function leave(runner: Runner, seconds: number, clock: number) {
  const ahead = runner.leader?.runner
  const safe = followLimit(runner)
  if (runner.startedAt === undefined) {
    const since = ahead ? (ahead.startedAt ?? Infinity) + REACTION : START
    if (clock < since || safe === 0) return
    runner.startedAt = clock
  }
  const wanted = Math.min(runner.speed + ACCELERATION * seconds, speedLimit(runner))
  runner.speed = Math.min(wanted, safe)
  runner.distance -= runner.speed * seconds
  runner.isGone = !isInView(runner)
}

/* ---- Chegada: todos fazem o mesmo caminho, no mesmo ritmo, como na entrada da cena ---- */

const APPROACH = { distance: 15, time: 1.8, delay: 0.2, wave: 0.11, power: 2.6 } as const

const approachOf = ({ car }: Runner, clock: number) =>
  Math.min(1, Math.max(0, (clock - APPROACH.delay - car.order * APPROACH.wave) / APPROACH.time))

function arrive(runner: Runner, clock: number) {
  const { distance, time, power } = APPROACH
  const left = 1 - approachOf(runner, clock)
  runner.distance = runner.home + distance * left ** power
  runner.speed = ((distance * power) / time) * left ** (power - 1)
}

/* ---- Outro sentido: dá uma volta por fora da cena e para onde estava ---- */

const LOOP = { distance: 20, end: 8.5, time: 4.4, rush: 0.16, rest: 0.26 } as const

function loop({ car }: Runner, clock: number): Pose {
  const { distance, end, time, rush, rest } = LOOP
  const t = Math.min(1, clock / time)
  const pace = 1 / (1 - rush / 2 - rest / 2)
  const done =
    t < rush
      ? (pace * t * t) / (2 * rush)
      : t < 1 - rest
        ? pace * (t - rush / 2)
        : 1 - (pace * (1 - t) ** 2) / (2 * rest)
  const pose = poseAt(lanes[car.lane], car.stop - done * distance)
  return pose.x > end ? { ...pose, x: pose.x - distance } : pose
}

/* ---- Trânsito ---- */

export interface Traffic {
  subscribe: (listener: () => void) => () => void
  lookOf: (car: Car) => Look
  /** Quantas flechadas acertaram o começo da fila: ímpar destrava, par trava de novo. */
  shots: () => number
  /** Se a segunda saída do bairro está aberta. */
  isOpen: () => boolean
  /** Uma flechada. Quem já está saindo acaba de sair antes de a fila voltar. */
  shoot: () => void
  /** Avança o relógio; devolve se ainda há alguém andando. */
  advance: (seconds: number) => boolean
  /** Pula para o fim, sem movimento. */
  finish: () => void
}

export function createTraffic(): Traffic {
  const runners = cars.map(createRunner)
  const byHome = (first: Runner, second: Runner) => first.home - second.home
  const pick = (test: (car: Car) => boolean) => runners.filter(({ car }) => test(car)).sort(byHome)

  // As três filas, da frente para trás: quem passa pelo bairro e quem segue em cada faixa.
  const town = pick(({ through }) => through)
  const right = pick(({ lane, through }) => lane === 'exit' && !through)
  const left = pick(({ lane, through }) => lane === 'fast' && !through)
  const others = pick(({ lane }) => lane !== 'exit' && lane !== 'fast')
  const cutter = town.find(({ route }) => route === cuttingIn)!
  for (const line of [town, right, left]) {
    line.slice(1).forEach((runner, index) => {
      runner.leader = { runner: line[index], shift: 0, until: -Infinity }
    })
  }
  // Quem segue reto espera o último do bairro virar a esquina, e o espertinho sair da frente.
  right[0].leader = { runner: lastOf(town), shift: 0, until: 2.7 }
  left[0].leader = { runner: cutter, shift: CUT_IN, until: CUT_IN - 0.45 }
  const queue = [...town, ...right, ...left]
  const isFlowing = () => shots % 2 === 1

  const listeners = new Set<() => void>()
  let looks = new Map<Car, Look>()
  let shots = 0
  let isOpen = false
  let phase: 'still' | 'leaving' | 'arriving' = 'still'
  let clock = 0
  let hurry = 1
  let loopClock: number = LOOP.time

  function lookOf(runner: Runner): Look {
    if (others.includes(runner)) {
      return loopClock < LOOP.time ? { ...loop(runner, loopClock), braking: false } : 'parked'
    }
    if (phase === 'still') return isOpen ? 'gone' : 'parked'
    if (phase === 'leaving') {
      if (runner.isGone) return 'gone'
      return runner.startedAt === undefined ? 'parked' : { ...poseOf(runner), braking: false }
    }
    const progress = approachOf(runner, clock)
    if (progress === 1) return 'parked'
    return isInView(runner) ? { ...poseOf(runner), braking: progress > 0.4 } : 'gone'
  }

  function publish() {
    looks = new Map(runners.map((runner) => [runner.car, lookOf(runner)]))
    listeners.forEach((listener) => listener())
  }

  function startLeaving() {
    for (const runner of queue) {
      const isParked = phase === 'still' || approachOf(runner, clock) === 1
      runner.isGone = !isParked && !isInView(runner)
      runner.startedAt = isParked ? undefined : 0
      if (isParked) Object.assign(runner, { distance: runner.home, speed: 0 })
    }
    phase = 'leaving'
    clock = 0
    isOpen = true
  }

  function startArriving() {
    phase = 'arriving'
    clock = 0
    isOpen = false
    queue.forEach((runner) => arrive(runner, clock))
  }

  function step(seconds: number) {
    clock += seconds
    loopClock = Math.min(LOOP.time, loopClock + seconds)
    if (phase === 'arriving') {
      queue.forEach((runner) => arrive(runner, clock))
      if (queue.every((runner) => approachOf(runner, clock) === 1)) phase = 'still'
    }
    if (phase === 'leaving') {
      queue.filter(({ isGone }) => !isGone).forEach((runner) => leave(runner, seconds, clock))
      if (queue.every(({ isGone }) => isGone)) {
        if (isFlowing()) phase = 'still'
        else startArriving()
      }
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    lookOf: (car) => looks.get(car) ?? 'parked',
    shots: () => shots,
    isOpen: () => isOpen,
    shoot() {
      shots += 1
      if (isFlowing() && phase !== 'leaving') startLeaving()
      if (!isFlowing() && phase === 'still') startArriving()
      if (loopClock === LOOP.time) loopClock = 0
      publish()
    },
    advance(seconds) {
      // Se a rua já vai travar de novo, quem ainda está saindo se apressa.
      const goal = phase === 'leaving' && !isFlowing() ? HURRY : 1
      hurry += (goal - hurry) * (1 - Math.exp(-6 * seconds))
      const steps = Math.max(1, Math.ceil(seconds * 120))
      for (let index = 0; index < steps; index += 1) step((seconds * hurry) / steps)
      publish()
      return phase !== 'still' || loopClock < LOOP.time
    },
    finish() {
      phase = 'still'
      isOpen = isFlowing()
      loopClock = LOOP.time
      publish()
    },
  }
}
