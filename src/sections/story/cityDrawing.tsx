import {
  Fragment,
  memo,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react'
import arrow from '../../cursor/arrow-lit.svg'
import { Box } from '../IsoBox'
import { UNIT, isoPoints, type Point3 } from '../isometric'
import {
  VIEW,
  facing,
  isFacing,
  normalOf,
  placeAt,
  plate,
  randomFrom,
  screen,
  sideOf,
  solid,
  toPath,
  translate,
  type Face,
  type Place,
  type Slab,
} from './cityGeometry'
import {
  FIELD,
  HIGHWAY,
  LENGTH,
  MEDIAN,
  SECOND_EXIT,
  STOP_LINE,
  cars,
  lanes,
  markerSpot,
  mouths,
  pieces,
  shells,
  streets,
  type Car,
  type Footprint,
  type House,
  type Model,
  type Mouth,
  type Piece,
  type Stretch,
  type Tower,
} from './cityPlan'
import type { Look, Traffic } from './cityTraffic'

/*
 * Desenho da cidade: chão, ruas e, por cima, as peças da planta de trás para a frente. Decorativo;
 * a legenda da cena conta o que ele mostra.
 */

const round = (value: number, places = 3) => Number(value.toFixed(places))

const vars = (values: Record<`--${string}`, number>) =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, round(value)]),
  ) as CSSProperties

interface FacesProps {
  className: string
  faces: Face[]
}

/** Faces com um tom por lado, como em IsoBox. */
function Faces({ className, faces }: FacesProps) {
  return (
    <g className={`iso ${className}`}>
      {facing(faces).map((face, index) => (
        <polygon
          key={index}
          className={`iso__${sideOf(normalOf(face))}`}
          points={isoPoints(...face)}
        />
      ))}
    </g>
  )
}

/** Faces de um tom só, todas no mesmo traço. */
function Flat({ className, faces }: FacesProps) {
  const visible = facing(faces)
  return visible.length > 0 && <path className={className} d={toPath(visible)} />
}

/* ---- Carros ---- */

/** Rodas dos dois lados; as do lado de lá somem com as outras faces escondidas. */
function wheels(place: Place, half: number, axles: number[], radius = 0.08): Face[] {
  const angles = Array.from({ length: 10 }, (_, index) => (index * Math.PI) / 5)
  return axles.flatMap((axle) =>
    [-half, half].map((w) =>
      angles.map((angle) =>
        place(axle - Math.sign(w) * radius * Math.cos(angle), w, radius * (1 + Math.sin(angle))),
      ),
    ),
  )
}

interface CarShapeProps {
  model: Model
  /** Para onde aponta, em graus inteiros. */
  heading: number
  tone: string
  braking?: boolean
}

/** Um modelo virado para `heading`: de costas, freios e placa; de frente, faróis. */
const CarShape = memo(function CarShape({ model, heading, tone, braking = true }: CarShapeProps) {
  const place = placeAt(0, 0, heading)
  const half = LENGTH[model] / 2
  const side = model === 'truck' ? 0.21 : shells[model].width / 2
  const box = (l0: number, l1: number, w: number, z0: number, z1: number) =>
    solid(place, [l0, l1, -w, w, z0], [l0, l1, -w, w, z1])
  const pair = (l: number) => [
    plate(place, l, [-side + 0.02, -side + 0.11], [0.1, 0.16]),
    plate(place, l, [side - 0.11, side - 0.02], [0.1, 0.16]),
  ]
  const lights = (
    <>
      <Flat className={`city__brake${braking ? '' : ' city__brake--off'}`} faces={pair(-half)} />
      <Flat
        className="city__lamp"
        faces={[plate(place, -half, [-0.05, 0.05], [0.09, 0.14]), ...pair(half)]}
      />
    </>
  )

  if (model === 'truck') {
    const window = [place(0.44, -side, 0.24), place(0.7, -side, 0.24)]
    const top = [place(0.7, -side, 0.39), place(0.44, -side, 0.39)]
    return (
      <>
        <Faces className="city__glass" faces={box(-half, half, side - 0.02, 0.06, 0.14)} />
        <Faces className={tone} faces={box(half - 0.42, half, side, 0.08, 0.44)} />
        <Faces className="city__glass" faces={[[...window, ...top]]} />
        <Faces className={tone} faces={box(-half, half - 0.48, side + 0.02, 0.14, 0.62)} />
        <Faces className={tone} faces={[plate(place, -half, [-0.012, 0.012], [0.18, 0.58])]} />
        <Flat className="city__tire" faces={wheels(place, side + 0.02, [-0.5, 0.56], 0.09)} />
        {lights}
      </>
    )
  }

  const { belt, cabin } = shells[model]
  const low: Slab = [...cabin.low, -side + 0.02, side - 0.02, belt]
  const glass = solid(place, low, [...cabin.high, -side + 0.05, side - 0.05, cabin.z])
  const bed = [
    place(-half + 0.05, -0.15, belt),
    place(-0.14, -0.15, belt),
    place(-0.14, 0.15, belt),
    place(-half + 0.05, 0.15, belt),
  ]
  return (
    <>
      <Faces className={tone} faces={box(-half, half, side, 0.05, belt)} />
      <Flat className="city__tire" faces={wheels(place, side, [-half * 0.6, half * 0.62])} />
      {lights}
      {model === 'pickup' && <Faces className="city__glass" faces={[bed]} />}
      <Faces className="city__glass" faces={glass.slice(0, 4)} />
      <Faces className={tone} faces={glass.slice(4)} />
    </>
  )
})

/** Alcance dos faróis no asfalto, a partir do centro do carro. */
const BEAM = { from: 0.4, to: 1.7 } as const

/** Só o sentido livre tem asfalto à frente para iluminar; ele anda sempre para a direita. */
function Beam() {
  const { from, to } = BEAM
  return (
    <polygon
      className="city__beam"
      points={isoPoints([from, -0.13, 0], [to, -0.36, 0], [to, 0.36, 0], [from, 0.13, 0])}
    />
  )
}

function BeamLight() {
  const [x1, y1] = screen([BEAM.from, 0, 0])
  const [x2, y2] = screen([BEAM.to, 0, 0])
  return (
    <linearGradient id="city-beam" gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
      <stop offset="0" stopColor="var(--orange-light)" stopOpacity="0.75" />
      <stop offset="1" stopColor="var(--orange-light)" stopOpacity="0" />
    </linearGradient>
  )
}

const isFree = ({ lane }: Car) => lane === 'back' || lane === 'backFast'

const spriteId = (car: Car, { heading }: Stretch) =>
  `city-${isFree(car) ? 'free' : 'queue'}-${car.model}-${heading}`

const toneOf = (car: Car) => (isFree(car) ? 'iso--steel' : 'iso--orange')

interface Motion {
  /** Falso quando a entrada não vai tocar: aí o desenho só tem os carros já parados. */
  moving: boolean
}

interface InTraffic {
  traffic: Traffic
}

/** Trechos por onde o carro passa ao chegar; o primeiro é aquele em que ele para. */
function route({ lane, stop }: Car, moving: boolean) {
  const stretches = lanes[lane].filter(({ to }) => to > stop)
  return moving ? stretches : stretches.slice(0, 1)
}

/** Um desenho por modelo e direção; os carros da cena só apontam para eles. */
function CarSprites({ moving }: Motion) {
  const sprites = new Map<string, ReactNode>()
  for (const car of cars) {
    for (const stretch of route(car, moving)) {
      const id = spriteId(car, stretch)
      sprites.set(
        id,
        <g key={id} id={id}>
          {isFree(car) && <Beam />}
          <CarShape model={car.model} heading={stretch.heading} tone={toneOf(car)} />
        </g>,
      )
    }
  }
  return [...sprites.values()]
}

/** Um dado do carro nesta hora: quem usa só é refeito quando esse dado muda. */
const useLook = <T,>(traffic: Traffic, car: Car, read: (look: Look) => T) =>
  useSyncExternalStore(
    traffic.subscribe,
    () => read(traffic.lookOf(car)),
    () => read('parked'),
  )

const stateOf = (look: Look) => (typeof look === 'string' ? look : 'moving')
const headingOf = (look: Look) =>
  typeof look === 'string' ? 0 : (Math.round(look.heading) + 360) % 360
const isBraking = (look: Look) => typeof look !== 'string' && look.braking

/**
 * Carro andando depois de uma flechada. O lugar muda a cada quadro e vai direto para o desenho; o
 * React só entra quando ele vira ou pisa no freio.
 */
function MovingCar({ car, traffic }: InTraffic & { car: Car }) {
  const group = useRef<SVGGElement>(null)
  const heading = useLook(traffic, car, headingOf)
  const braking = useLook(traffic, car, isBraking)
  useLayoutEffect(() => {
    const move = () => {
      const look = traffic.lookOf(car)
      if (typeof look === 'string') return
      group.current?.setAttribute('transform', translate([look.x, look.y, 0]))
    }
    move()
    return traffic.subscribe(move)
  }, [car, traffic])

  return (
    <g ref={group} className="city__car city__car--moving">
      {isFree(car) && <Beam />}
      <CarShape model={car.model} heading={heading} tone={toneOf(car)} braking={braking} />
    </g>
  )
}

/**
 * Quem vira a esquina ou muda de faixa tem um desenho em cada trecho do caminho, e o CSS mostra só
 * o do trecho em que o carro está.
 */
function CarOnLane({ car, moving, traffic }: Motion & InTraffic & { car: Car }) {
  const state = useLook(traffic, car, stateOf)
  if (state === 'gone') return <g className="city__car" />
  if (state === 'moving') return <MovingCar car={car} traffic={traffic} />

  const stretches = route(car, moving)
  const kind = isFree(car) ? ' city__car--free' : stretches.length > 1 ? ' city__car--turning' : ''
  return (
    <g className={`city__car${kind}`} style={vars({ '--stop': car.stop, '--order': car.order })}>
      {stretches.map((stretch, index) => {
        const { from, to, x, y, heading } = stretch
        const at = index === 0 ? car.stop : from
        const [cx, cy] = screen(placeAt(x, y, heading)(from - at, 0, 0))
        const [dx, dy] = screen(placeAt(0, 0, heading)(-1, 0, 0))
        return (
          <use
            key={from}
            className={index === 0 ? 'city__pose' : 'city__pose city__pose--passing'}
            href={`#${spriteId(car, stretch)}`}
            x={cx}
            y={cy}
            style={vars({ '--at': at, '--from': from, '--to': to, '--dx': dx, '--dy': dy })}
          />
        )
      })}
    </g>
  )
}

/* ---- Prédios ---- */

/** Janelas em grade nas duas faces visíveis; as poucas acesas saem de um sorteio fixo. */
function windowsOf({ x0, x1, y0, y1, h, pane }: Tower, seed: number) {
  const random = randomFrom(seed)
  const [lit, dark]: Face[][] = [[], []]
  const [bottom, top] = [0.16, h - 0.12]
  const rows = Math.max(1, Math.round((top - bottom) / pane[1]))
  const cellH = (top - bottom) / rows
  const wall = (width: number, at: (s: number, z: number) => Point3) => {
    const columns = Math.round((width - 0.16) / pane[0])
    const cellW = (width - 0.16) / columns
    for (let cell = 0; cell < rows * columns; cell += 1) {
      const s0 = 0.08 + ((cell % columns) + 0.2) * cellW
      const z0 = bottom + (Math.floor(cell / columns) + 0.24) * cellH
      const [s1, z1] = [s0 + 0.6 * cellW, z0 + 0.56 * cellH]
      const target = random() < 0.16 ? lit : dark
      target.push([at(s0, z1), at(s1, z1), at(s1, z0), at(s0, z0)])
    }
  }
  wall(x1 - x0, (s, z) => [x0 + s, y1, z])
  wall(y1 - y0, (s, z) => [x1, y0 + s, z])
  return { lit: toPath(lit), dark: toPath(dark) }
}

function TowerShape({ tower, seed }: { tower: Tower; seed: number }) {
  const { x0, x1, y0, y1, h, tone, roof } = tower
  const { lit, dark } = windowsOf(tower, seed)
  const terrace = floor({ x0: x0 + 0.12, x1: x1 - 0.12, y0: y0 + 0.12, y1: y1 - 0.12 }, h)
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2]
  return (
    <>
      <Box x={x0} y={y0} w={x1 - x0} d={y1 - y0} h={h} tone={tone} />
      <polygon className={`city__terrace--${tone}`} points={isoPoints(...terrace)} />
      <path className={`city__pane--${tone}`} d={dark} />
      <path className="city__pane--lit" d={lit} />
      {roof === 'deck' && (
        <Box x={x0 + 0.3} y={y0 + 0.3} z={h} w={0.75} d={0.8} h={0.28} tone="steel" />
      )}
      {roof === 'tank' && <Box x={x0 + 0.3} y={y0 + 0.3} z={h} w={0.5} d={0.5} h={0.36} />}
      {roof === 'mast' && (
        <>
          <Box x={cx - 0.45} y={cy - 0.45} z={h} w={0.9} d={0.9} h={0.42} />
          <Box x={cx - 0.05} y={cy - 0.05} z={h + 0.42} w={0.1} d={0.1} h={0.95} tone="steel" />
          <Box x={cx - 0.05} y={cy - 0.05} z={h + 1.37} w={0.1} d={0.1} h={0.1} tone="orange" />
        </>
      )}
    </>
  )
}

/* ---- Casas ---- */

const WALLS = 0.6
/** Alto das portas e janelas: passa uma pessoa em pé, mais alta que um carro. */
const LINTEL = 0.38
/** Inclinação do telhado, acima de 45°: a água de trás não aparece. */
const PITCH = 1.06
const EAVES = 0.06
const SLAB = 0.05

function HouseShape({ house }: { house: House }) {
  const { x0, x1, y0, y1, ridge, lit } = house
  const place = placeAt((x0 + x1) / 2, (y0 + y1) / 2, ridge === 'x' ? 0 : 90)
  const [w, d] = [(x1 - x0) / 2, (y1 - y0) / 2]
  const [long, wide] = ridge === 'x' ? [w, d] : [d, w]
  const top = houseHeight(house)
  const body = solid(place, [-long, long, -wide, wide, 0], [-long, long, -wide, wide, WALLS])
  const gable = [
    place(long, -wide, 0),
    place(long, wide, 0),
    place(long, wide, WALLS),
    place(long, 0, top),
    place(long, -wide, WALLS),
  ]
  // O telhado passa das paredes e desce com a mesma inclinação.
  const [l, half, drip] = [long + EAVES, wide + EAVES, WALLS - EAVES * PITCH]
  const roof = solid(place, [-l, l, -half, half, drip], [-l, l, 0, 0, top])
  const slab = solid(place, [-l, l, -half, half, drip - SLAB], [-l, l, -half, half, drip])
  const edge = [
    place(l, -half, drip - SLAB),
    place(l, 0, top - SLAB),
    place(l, half, drip - SLAB),
    place(l, half, drip),
    place(l, 0, top),
    place(l, -half, drip),
  ]
  const onLeft = (s: number, z: number): Point3 => [x0 + s, y1, z]
  const onRight = (s: number, z: number): Point3 => [x1, y0 + s, z]
  const hole = (at: typeof onLeft, s: number, size: number, sill = 0.18) => [
    at(s, LINTEL),
    at(s + size, LINTEL),
    at(s + size, sill),
    at(s, sill),
  ]
  return (
    <>
      <Faces className="city__wall" faces={[body[0], body[2], gable]} />
      <path
        className="city__pane--steel"
        d={toPath([hole(onLeft, 0.14, 0.17, 0), hole(onRight, 0.14, 0.2)])}
      />
      <path
        className={lit ? 'city__pane--lit' : 'city__pane--steel'}
        d={toPath([hole(onLeft, 0.48, 0.22), hole(onRight, 0.48, 0.2)])}
      />
      <Faces className="city__roof" faces={[roof[0], roof[2]]} />
      <Flat className="city__fascia" faces={[slab[0], slab[2], edge]} />
    </>
  )
}

function houseHeight({ x0, x1, y0, y1, ridge }: House): number {
  return WALLS + (PITCH * (ridge === 'x' ? y1 - y0 : x1 - x0)) / 2
}

/* ---- Árvores ---- */

/** Anéis da copa, de baixo para cima. */
const CROWN = [
  { radius: 0.11, z: 0.3 },
  { radius: 0.29, z: 0.5 },
  { radius: 0.27, z: 0.76 },
  { radius: 0.14, z: 0.98 },
]

/** Copas diferentes, para as árvores não parecerem carimbadas. */
const CROWNS = [0, 1, 2]

/** Copa facetada; a luz vem da direita e de cima, como nos blocos. */
function Crown({ seed }: { seed: number }) {
  const random = randomFrom(seed)
  const spin = random() * Math.PI
  const rings = CROWN.map(({ radius, z }, ring) =>
    Array.from({ length: 6 }, (_, index): Point3 => {
      const angle = spin + ((index + ring / 2) * Math.PI) / 3
      const reach = radius * (0.86 + 0.28 * random())
      return [reach * Math.cos(angle), reach * Math.sin(angle), z]
    }),
  )
  const facets = rings.slice(1).flatMap((ring, level) =>
    ring.flatMap((corner, index) => {
      const next = (index + 1) % 6
      const below = rings[level]
      return [
        [below[index], below[next], corner],
        [below[next], ring[next], corner],
      ]
    }),
  )
  return [...facets, rings[rings.length - 1]].map((facet, index) => {
    const normal = normalOf(facet)
    if (!isFacing(normal)) return null
    const [nx, ny, nz] = normal
    const light = (0.62 * nx + 0.08 * ny + 0.78 * nz) / Math.hypot(nx, ny, nz)
    const tone = ['deep', 'low', 'mid', 'high'][[0.12, 0.48, 0.78].filter((t) => light > t).length]
    return <polygon key={index} className={`city__leaf--${tone}`} points={isoPoints(...facet)} />
  })
}

function TreeSprites() {
  return CROWNS.map((seed) => (
    <Fragment key={seed}>
      <g id={`city-crown-${seed}`} className="city__crown">
        <Crown seed={seed} />
      </g>
      <g id={`city-tree-${seed}`}>
        <line className="city__trunk" y2={-0.4 * UNIT} />
        <use href={`#city-crown-${seed}`} />
      </g>
    </Fragment>
  ))
}

/** Arbustos do canteiro central: as mesmas copas, pequenas e encostadas no chão. */
function Shrubs() {
  const middle = (MEDIAN.y0 + MEDIAN.y1) / 2
  return Array.from({ length: 18 }, (_, index) => {
    const size = index % 3 === 1 ? 0.42 : 0.34
    const spot: Point3 = [index * 1.1 - 7.3, middle, -CROWN[0].z * size]
    return (
      <use
        key={index}
        href={`#city-crown-${index % CROWNS.length}`}
        transform={`${translate(spot)} scale(${size})`}
      />
    )
  })
}

/* ---- Marcador ---- */

interface FloorCircleProps {
  at: Point3
  radius: number
  className?: string
}

/** Um círculo no chão vira uma elipse de semi-eixos 1,2247 e 0,7071 do raio. */
function FloorCircle({ at, radius, className }: FloorCircleProps) {
  const [cx, cy] = screen(at)
  return (
    <ellipse
      className={className}
      cx={cx}
      cy={cy}
      rx={round(1.2247 * radius * UNIT, 1)}
      ry={round(0.7071 * radius * UNIT, 1)}
    />
  )
}

const useShots = (traffic: Traffic) =>
  useSyncExternalStore(traffic.subscribe, traffic.shots, () => 0)

function MarkerRing({ traffic }: InTraffic) {
  return (
    <g className="city__ring">
      <FloorCircle className="city__glow" at={markerSpot} radius={0.95} />
      <FloorCircle key={useShots(traffic)} className="city__pulse" at={markerSpot} radius={0.56} />
      <FloorCircle className="city__circle" at={markerSpot} radius={0.56} />
    </g>
  )
}

/**
 * Alfinete com a exclamação dos avisos de jogo de cidade. No verso, em espelho, fica o sinal de
 * resolvido: ele vira quando o trânsito destrava. Depois da flechada, ela fica cravada no pé dele.
 */
function MarkerPin({ traffic }: InTraffic) {
  const shots = useShots(traffic)
  return (
    <g transform={translate(markerSpot)}>
      <g className="city__pin">
        <path className="city__pin-stem" d="M-1.5-84h3v84h-3z" />
        <g className="city__pin-head">
          <path d="M0-78C-6-92-29-104-29-128A29 29 0 0 1 29-128C29-104 6-92 0-78Z" />
          <path
            className="city__pin-mark"
            d="M-4-145h8l-1.6 22h-4.8zM-3.7-113.5a3.7 3.7 0 1 0 7.4 0a3.7 3.7 0 1 0-7.4 0z"
          />
          <path className="city__pin-check" d="M12.5-127.5L4-118.5L-12-137" />
        </g>
      </g>
      {shots > 0 && (
        <image key={shots} className="city__arrow" href={arrow} width="32" height="32" />
      )}
    </g>
  )
}

/* ---- Chão ---- */

const floor = ({ x0, x1, y0, y1 }: Footprint, z = 0): Face => [
  [x0, y0, z],
  [x1, y0, z],
  [x1, y1, z],
  [x0, y1, z],
]

function Line({ from, to, className }: { from: Point3; to: Point3; className?: string }) {
  return <polyline className={className} points={isoPoints(from, to)} />
}

/** Esquinas arredondadas de uma rua com a rodovia; entra um pouco nela, para não deixar emenda. */
function mouthShape({ x, half, side, radius }: Mouth): Face {
  const [edge, away] = side === 'bairro' ? [HIGHWAY.y0, -1] : [HIGHWAY.y1, 1]
  const corner = (hand: number) => [
    ...Array.from({ length: 11 }, (_, step): Point3 => {
      const angle = (step / 10) * (Math.PI / 2)
      return [
        x + hand * (half + radius * (1 - Math.cos(angle))),
        edge + away * radius * (1 - Math.sin(angle)),
        0,
      ]
    }),
    [x + hand * (half + radius), edge - away * 0.2, 0] as Point3,
  ]
  return [...corner(1), ...corner(-1).reverse()]
}

/** Linha branca do acostamento, interrompida onde as ruas chegam. */
function Edge({ side }: { side: Mouth['side'] }) {
  const y = side === 'bairro' ? HIGHWAY.y0 + 0.1 : HIGHWAY.y1 - 0.1
  const gaps = mouths.filter((mouth) => mouth.side === side)
  const starts = [HIGHWAY.x0, ...gaps.map(({ x, half, radius }) => x + half + radius)]
  const ends = [...gaps.map(({ x, half, radius }) => x - half - radius), HIGHWAY.x1]
  return starts.map((start, index) => (
    <Line key={start} className="city__edge" from={[start, y, 0]} to={[ends[index], y, 0]} />
  ))
}

/** A rua que falta, medida em unidades do chão: assim ela cresce na direção em que é desenhada. */
function SecondExit() {
  const { x0, x1, y0, y1 } = SECOND_EXIT
  const [width, height] = [round(x1 - x0), round(y1 - y0)]
  const axes = [...screen([1, 0, 0]), ...screen([0, 1, 0]), ...screen([x0, y0, 0])]
  return (
    <g transform={`matrix(${axes.join(' ')})`}>
      <rect
        className="city__opening city__opening--plan"
        y="0.02"
        width={width}
        height={round(height - 0.04)}
      />
      <rect className="city__opening city__asphalt" width={width} height={height} />
    </g>
  )
}

function Roads() {
  const { x0, x1 } = HIGHWAY
  return (
    <>
      <path
        className="city__asphalt"
        d={toPath([HIGHWAY, ...streets].map((road) => floor(road)))}
      />
      <path className="city__asphalt" d={toPath(mouths.map(mouthShape))} />
      <SecondExit />
      <polygon className="city__median" points={isoPoints(...floor(MEDIAN))} />
      <Shrubs />
      <Edge side="bairro" />
      <Edge side="centro" />
      <Line className="city__dashes" from={[x0, 0.8, 0]} to={[x1, 0.8, 0]} />
      <Line className="city__dashes" from={[x0, 2.72, 0]} to={[x1, 2.72, 0]} />
      <Line className="city__dashes" from={[0, -0.3, 0]} to={[0, STOP_LINE, 0]} />
      <Line className="city__stop" from={[0.07, STOP_LINE, 0]} to={[0.6, STOP_LINE, 0]} />
    </>
  )
}

/** Quem joga: posição no campinho e o desenho, em pixels a partir dos pés. */
const players: { at: readonly [x: number, y: number]; flip?: boolean; pose: string }[] = [
  { at: [-5.14, -2.14], pose: 'M0-6L-2.6 0M0-6L2.6 0M0-11L-3.6-14.4M0-11L3.6-14.4' },
  { at: [-4.5, -2.45], pose: 'M0-6L-3.4-1.6L-5.6-3M0-6L3 0M0-11L-3.4-8M0-11L3.4-9.4' },
  { at: [-4.05, -1.85], flip: true, pose: 'M0-6L-1.6 0M0-6L4.6-3.4M0-11L-3.6-9M0-11L3-12.4' },
  { at: [-3.5, -2.6], pose: 'M0-6L-1.8 0M0-6L1.8 0M0-11L-2.6-7M0-11L2.6-7' },
  { at: [-3.18, -2.05], pose: 'M0-6L-2.6 0M0-6L2.6 0M0-11L-3.6-14.4M0-11L3.6-14.4' },
]

/** Campinho com uma pelada: ninguém ali parece ter visto a fila. */
function Field() {
  const { x0, x1, y0, y1 } = FIELD
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2]
  const inner = { x0: x0 + 0.12, x1: x1 - 0.12, y0: y0 + 0.12, y1: y1 - 0.12 }
  const area = (from: number, to: number) => ({ x0: from, x1: to, y0: cy - 0.46, y1: cy + 0.46 })
  const lines = [inner, area(inner.x0, inner.x0 + 0.36), area(inner.x1 - 0.36, inner.x1)]
  const goal = (x: number) =>
    isoPoints([x, cy - 0.3, 0], [x, cy - 0.3, 0.4], [x, cy + 0.3, 0.4], [x, cy + 0.3, 0])
  return (
    <>
      <polygon className="city__field" points={isoPoints(...floor(FIELD))} />
      <g className="city__chalk">
        <path d={toPath(lines.map((line) => floor(line)))} />
        <Line from={[cx, inner.y0, 0]} to={[cx, inner.y1, 0]} />
        <FloorCircle at={[cx, cy, 0]} radius={0.24} />
      </g>
      <polyline className="city__goal" points={goal(inner.x0)} />
      <g className="city__players">
        {players.map(({ at: [x, y], flip, pose }, index) => (
          <g key={index} transform={`${translate([x, y, 0])} scale(${flip ? -1.2 : 1.2} 1.2)`}>
            <path d={pose} />
            <path className="city__shirt" d="M0-6.6V-10.8" />
            <circle cy="-14.4" r="2.1" />
          </g>
        ))}
        <circle className="city__ball" r="2" transform={translate([-4.16, -1.75, 0.04])} />
      </g>
      <polyline className="city__goal" points={goal(inner.x1)} />
    </>
  )
}

/** Lotes de duas unidades, com linhas de sobra para a cidade parecer continuar. */
function Grid() {
  const lines = Array.from({ length: 13 }, (_, index) => index * 2 - 11).flatMap((at): Face[] => [
    [
      [at, -19, 0],
      [at, 19, 0],
    ],
    [
      [-19, at, 0],
      [19, at, 0],
    ],
  ])
  return <path className="city__grid" d={toPath(lines)} />
}

/* ---- Cena ---- */

/** A onda da entrada corre do fundo para a frente: 0 no bairro, 1 nos últimos prédios. */
const wave = ({ x0, y0 }: Footprint) => (x0 + y0 + 12) / 27

interface RisingProps {
  on: Footprint
  height: number
  id: number
  children: ReactNode
}

/** Peça que sobe do chão na entrada: o recorte esconde o que ainda está abaixo dele. */
function Rising({ on, height, id, children }: RisingProps) {
  const clip = `city-ground-${id}`
  const [x0, x1, y0, y1] = [on.x0 - 0.1, on.x1 + 0.1, on.y0 - 0.1, on.y1 + 0.1]
  const sky = height + 2
  const sunk = (height + (x1 - x0 + y1 - y0) / 2) * UNIT
  return (
    <g clipPath={`url(#${clip})`}>
      <clipPath id={clip}>
        <polygon
          points={isoPoints([x0, y1, 0], [x1, y1, 0], [x1, y0, 0], [x1, y0, sky], [x0, y1, sky])}
        />
      </clipPath>
      <g className="city__rise" style={vars({ '--sunk': sunk, '--wave': wave(on) })}>
        {children}
      </g>
    </g>
  )
}

interface PieceShapeProps extends Motion, InTraffic {
  piece: Piece
  id: number
}

function PieceShape({ piece, id, moving, traffic }: PieceShapeProps) {
  switch (piece.kind) {
    case 'car':
      return <CarOnLane car={piece} moving={moving} traffic={traffic} />
    case 'marker':
      return <MarkerPin traffic={traffic} />
    case 'house':
      return (
        <Rising on={piece} height={houseHeight(piece)} id={id}>
          <HouseShape house={piece} />
        </Rising>
      )
    case 'tower':
      return (
        <Rising on={piece} height={piece.h + (piece.roof === 'mast' ? 1.5 : 0.4)} id={id}>
          <TowerShape tower={piece} seed={id} />
        </Rising>
      )
    case 'tree':
      return (
        <g transform={`${translate([piece.x, piece.y, 0])} scale(${piece.size})`}>
          <use
            className="city__tree"
            href={`#city-tree-${piece.crown}`}
            style={vars({ '--wave': wave(piece) })}
          />
        </g>
      )
  }
}

export const CityDrawing = memo(function CityDrawing({ moving, traffic }: Motion & InTraffic) {
  return (
    <svg
      className="city__svg"
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="city-glow">
          <stop offset="0.2" stopColor="var(--orange)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--orange)" stopOpacity="0" />
        </radialGradient>
        <BeamLight />
        <TreeSprites />
        <CarSprites moving={moving} />
      </defs>
      <Grid />
      <Field />
      <Roads />
      <MarkerRing traffic={traffic} />
      {pieces.map((piece, index) => (
        <PieceShape key={index} piece={piece} id={index} moving={moving} traffic={traffic} />
      ))}
    </svg>
  )
})
