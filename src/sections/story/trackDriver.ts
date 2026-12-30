/* Liga a corrida simulada ao desenho: onde pôr o carro, os riscos de velocidade e as marcas a cada quadro. */
import { ahead, round, toTheRight, type CircuitName, type Point, type Pose } from './trackCourse'
import { draw, puff, spark, stickArrow } from './trackEffects'
import { createLap, planOf, TREAD, WHEELBASE } from './trackLap'
import { createDetour, createSkid, SKID_TIME, type Detour, type Skid } from './trackSkid'

/** O que acontece se clicarem no carro: outra volta, uma flechada no pneu ou a volta à pista. */
export type Action = 'lap' | 'shoot' | 'recover'

/** `transform` que leva até essa posição um desenho feito na origem e virado para a direita. */
export const place = ({ x, y, heading }: Pose) =>
  `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((heading * 180) / Math.PI).toFixed(2)})`

/** Riscos de velocidade: o mesmo traço em camadas mais curtas, que somadas o apagam no fim. */
export const TRAIL = { layers: 4, seconds: 0.4, steps: 24 }

/** Por quanto tempo, em segundos, o lugar por onde o carro passou ainda vale como acerto. */
const LATE_SHOT = 0.35
/** Distância até o carro que vale como acerto: em comprimentos dele e, no mínimo, em pixels. */
const REACH = { cars: 0.8, pixels: 36 }

/** Flechadas antigas que deixam marcas e flecha na pista. */
const SCARS = 4
/** Distância percorrida entre uma nuvem de fumaça e a seguinte. */
const PUFF_EVERY = 13

const at = ({ x, y }: Point) => `${round(x)},${round(y)}`

/** Traço sem quinas: a curva passa pelo meio de cada trecho, e os pontos só a puxam. */
function smooth(points: Point[]): string {
  const bends = points.slice(1).map((next, index) => {
    const point = points[index]
    return `${at(point)} ${at({ x: (point.x + next.x) / 2, y: (point.y + next.y) / 2 })}`
  })
  return `M${at(points[0])}Q${bends.join(' ')}L${at(points[points.length - 1])}`
}

/** Múltiplos de `step` entre duas distâncias. */
function marksBetween(from: number, to: number, step: number): number[] {
  const first = Math.floor(from / step) + 1
  return Array.from({ length: Math.max(0, Math.floor(to / step) + 1 - first) }, (_, index) => {
    return (first + index) * step
  })
}

const prefersStill = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Conduz o carro desenhado em `traffic` enquanto houver volta, derrapagem ou rastro na pista. */
function createDriver(
  name: CircuitName,
  traffic: SVGSVGElement,
  follow: (car: Point) => void,
  report: (action: Action) => void,
) {
  const plan = planOf(name)
  const { circuit, line, poseAt, start } = plan
  const { car: size, width, height } = circuit
  const car = traffic.querySelector('.track__car')!
  const flash = traffic.querySelector('.track__flash')!
  const trail = [...traffic.querySelectorAll('.track__trail > path')]
  const ground = traffic.querySelector('.track__marks')!
  const air = traffic.querySelector('.track__smoke')!

  const newLap = () => createLap(line, start, Math.max(TRAIL.seconds, LATE_SHOT))
  let lap = newLap()
  let action: Action = 'lap'
  /** Derrapagem em curso ou terminada, com o carro fora da pista, e segundos desde a flechada. */
  let skid: Skid | undefined
  let slid = 0
  /** Pediram outra volta enquanto ele ainda derrapava. */
  let isHurried = false
  /** Caminho por onde ele volta à linha de corrida. */
  let detour: Detour | undefined
  /** Marcas dos pneus e flecha da derrapagem atual. */
  let scar: Element | undefined
  let arrow: Element | undefined
  let frame = 0
  let clock = 0

  const onLap = (distance: number) =>
    detour && distance < detour.end ? detour.poseAt(distance) : poseAt(distance)

  /** Onde o carro está, ou onde estava há alguns segundos, na volta ou na derrapagem. */
  function poseAgo(seconds = 0): Pose {
    if (!skid) return onLap(lap.distance(seconds))
    return seconds < slid ? skid.at(slid - seconds) : onLap(lap.distance(seconds - slid))
  }

  /** Roda de trás: a da direita (1) é a que leva a flechada. */
  const wheel = (pose: Pose, side: number) =>
    toTheRight(ahead(pose, (-size * WHEELBASE) / 2), side * size * TREAD)

  function drawTrail(isMoving: boolean) {
    const poses = Array.from({ length: TRAIL.steps + 1 }, (_, step) =>
      poseAgo((TRAIL.seconds * step) / TRAIL.steps),
    )
    const [left, right] = [-1, 1].map((side) =>
      poses.map((pose) => toTheRight(ahead(pose, -size / 2), side * size * 0.105)),
    )
    trail.forEach((layer, index) => {
      const steps = Math.max(1, Math.round(TRAIL.steps * (1 - index / TRAIL.layers) ** 1.4))
      const d = isMoving ? smooth(left.slice(0, steps + 1)) + smooth(right.slice(0, steps + 1)) : ''
      layer.setAttribute('d', d)
    })
  }

  /** Marcas das rodas de trás, da flechada até onde o carro está. */
  function drawScar({ traveled, poseAfter }: Skid) {
    const distance = traveled(slid)
    const poses = [0, ...marksBetween(0, distance, 5), distance].map(poseAfter)
    // Rabisco: cada pneu são duas passadas de lápis, que se abrem e se fecham sem acertar uma à outra.
    const tracks = [-1, 1].flatMap((side) =>
      [-1, 1].map((pass) =>
        smooth(
          poses.map((pose, step) =>
            toTheRight(
              { ...pose, ...wheel(pose, side) },
              pass * (1.6 + Math.sin(step * 2.4 + pass)),
            ),
          ),
        ),
      ),
    )
    scar?.setAttribute('d', tracks.join(''))
  }

  /** O que as rodas levantam: fumaça e faíscas no asfalto, poeira na brita. */
  function raise({ traveled, poseAfter, gravelAt }: Skid, from: number, to: number) {
    for (const distance of marksBetween(traveled(from), traveled(to), PUFF_EVERY)) {
      const [before, pose] = [poseAfter(distance - 1), poseAfter(distance)]
      const way = Math.atan2(pose.y - before.y, pose.x - before.x)
      const isDust = distance > gravelAt
      for (const side of [-1, 1]) puff(air, wheel(pose, side), way, isDust)
      if (!isDust) for (let i = 0; i < 3; i += 1) spark(air, wheel(pose, 1), way)
    }
  }

  function drawCar(isMoving = false) {
    const pose = poseAgo()
    car.setAttribute('transform', place(pose))
    car.toggleAttribute('data-braking', skid !== undefined || lap.braking)
    car.toggleAttribute('data-stalled', skid !== undefined && slid >= SKID_TIME)
    follow({ x: pose.x / width, y: pose.y / height })
    drawTrail(isMoving)
    traffic.toggleAttribute('data-moving', isMoving)
  }

  function offer(next: Action) {
    if (next !== action) report(next)
    action = next
  }

  function tick(now: number) {
    // Se a aba ficou parada, a corrida continua de onde estava.
    const seconds = Math.min(Math.max(now - clock, 0), 100) / 1000
    clock = now
    if (skid && slid < SKID_TIME) {
      const before = slid
      slid = Math.min(slid + seconds, SKID_TIME)
      raise(skid, before, slid)
      drawScar(skid)
    } else if (skid) {
      slid += seconds
      if (isHurried) recover()
    } else {
      const before = lap.distance()
      lap.advance(seconds)
      // Ele arranca da brita patinando.
      if (detour && before < detour.start + size)
        for (const distance of marksBetween(before, lap.distance(), PUFF_EVERY)) {
          const pose = onLap(distance)
          for (const side of [-1, 1]) puff(air, wheel(pose, side), pose.heading + Math.PI, true)
        }
      if (!lap.running) offer('lap')
    }
    const isMoving = skid
      ? slid < SKID_TIME + TRAIL.seconds
      : lap.running || lap.distance(TRAIL.seconds) < lap.distance()
    drawCar(isMoving)
    frame = isMoving ? requestAnimationFrame(tick) : 0
  }

  function run() {
    if (frame) return
    clock = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function halt() {
    cancelAnimationFrame(frame)
    frame = 0
  }

  function shoot() {
    const isStill = prefersStill()
    skid = createSkid(plan, poseAgo(), lap.distance(), isStill ? circuit.width * 0.5 : lap.speed)
    slid = 0
    isHurried = false
    scar = draw(ground, 'path', { class: 'track__scar' })
    arrow?.remove()
    arrow = stickArrow(car, { x: (-size * WHEELBASE) / 2, y: size * TREAD })
    while (ground.childElementCount >= 2 * SCARS) ground.firstElementChild?.remove()
    offer('recover')
    if (!isStill) return run()
    slid = SKID_TIME
    drawScar(skid)
    drawCar()
  }

  /** De volta à pista: a flecha se solta e fica no chão, com as marcas. */
  function recover() {
    if (!skid || slid < SKID_TIME) return
    if (prefersStill()) return reset()
    const { rest } = skid
    if (arrow) {
      arrow.setAttribute('transform', `${place(rest)} ${arrow.getAttribute('transform')}`)
      ground.append(arrow)
      arrow = undefined
    }
    skid = undefined
    detour = createDetour(plan, rest, lap.distance())
    lap.rejoin(detour.start, detour.end)
    flash.animate?.({ opacity: [0, 1, 0, 1, 0] }, 420)
    offer('shoot')
    run()
  }

  function race() {
    if (skid) {
      isHurried = true
      return recover()
    }
    // No meio de uma volta, ele dá um sinal: ouviu o pedido e vai passar direto pela linha.
    if (lap.running) flash.animate?.({ opacity: [0, 1, 0, 1, 0] }, 520)
    lap.request()
    offer('shoot')
    run()
  }

  /** Carro na largada, como se nada tivesse acontecido. */
  function reset() {
    halt()
    lap = newLap()
    skid = undefined
    detour = undefined
    arrow?.remove()
    arrow = undefined
    ground.replaceChildren()
    // Sem movimento não há volta para dar: resta a flechada.
    action = prefersStill() ? 'shoot' : 'lap'
    report(action)
    drawCar()
  }

  /** Se a flecha caiu perto do carro ou de onde ele passou há pouco. */
  function isNear(clientX: number, clientY: number): boolean {
    const box = traffic.getBoundingClientRect()
    const scale = width / (box.width || width)
    const spot = { x: (clientX - box.left) * scale, y: (clientY - box.top) * scale }
    const reach = Math.max(size * REACH.cars, REACH.pixels * scale)
    return Array.from({ length: 15 }, (_, step) => poseAgo((LATE_SHOT * step) / 14)).some(
      ({ x, y }) => Math.hypot(x - spot.x, y - spot.y) < reach,
    )
  }

  const act = () => ({ lap: race, shoot, recover })[action]()

  return { race, act, isNear, reset, halt }
}

/** A corrida na proporção do circuito que está na tela; as outras duas ficam paradas. */
export function createRace(
  stage: HTMLElement,
  target: HTMLElement,
  report: (action: Action) => void,
) {
  const drawings = [...stage.querySelectorAll<SVGSVGElement>('.track__traffic')]
  let onScreen: SVGSVGElement | undefined
  let driver: ReturnType<typeof createDriver> | undefined

  const follow = ({ x, y }: Point) => {
    target.style.transform = `translate(${(x * 100).toFixed(2)}%, ${(y * 100).toFixed(2)}%)`
  }

  /** Se a janela mudou de proporção, o carro recomeça na largada do circuito novo. */
  function current() {
    const shown = drawings.find((traffic) => traffic.checkVisibility?.() !== false) ?? drawings[0]
    if (driver && shown === onScreen) return driver
    driver?.reset()
    onScreen = shown
    driver = createDriver(shown.dataset.circuit as CircuitName, shown, follow, report)
    driver.reset()
    return driver
  }

  const onResize = () => void current()
  window.addEventListener('resize', onResize)
  current()

  return {
    /** Mais uma volta; fora da pista, o carro volta a ela. */
    race: () => current().race(),
    /** Clique no carro, que faz o que ele estiver oferecendo. */
    act: () => current().act(),
    isNear: (clientX: number, clientY: number) => current().isNear(clientX, clientY),
    stop() {
      window.removeEventListener('resize', onResize)
      driver?.halt()
    },
  }
}

export type Race = ReturnType<typeof createRace>
