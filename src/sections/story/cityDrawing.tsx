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
import { UNIT, isoPoints, type Point3 } from '../isometric'
import {
  VIEW,
  facing,
  normalOf,
  placeAt,
  randomFrom,
  screen,
  sideOf,
  solid,
  toPath,
  translate,
  type Face,
  type Place,
} from './cityGeometry'
import {
  FIELD,
  HIGHWAY,
  MEDIAN,
  PITCH,
  SECOND_EXIT,
  STOP_LINE,
  WALLS,
  cars,
  houseHeight,
  lanes,
  markerSpot,
  mouths,
  pieces,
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
import { CarShape } from './cityCar'
import { Clothes, Person } from './cityPeople'
import { STANDING, WALKING, type Outfit, type Pose } from './cityPoses'
import { GroundShadows, ShadeDefs, WallShade } from './cityShade'
import { RING, Skin, inset, ring } from './citySurface'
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

/** Cada modelo da fila tem o seu laranja, para ela não parecer um carimbo. */
const paints: Record<Model, string> = {
  sedan: 'orange',
  hatch: 'light',
  suv: 'deep',
  pickup: 'deep',
  truck: 'orange',
}

const paintOf = (car: Car) => (isFree(car) ? 'steel' : paints[car.model])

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
          <CarShape model={car.model} heading={stretch.heading} paint={paintOf(car)} />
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
/** De quantos em quantos graus um carro é redesenhado na curva: a cada grau, a animação engasgava. */
const TURN_STEP = 6
const headingOf = (look: Look) =>
  typeof look === 'string' ? 0 : (Math.round(look.heading / TURN_STEP) * TURN_STEP + 360) % 360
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
      <CarShape model={car.model} heading={heading} paint={paintOf(car)} braking={braking} />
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
function windowsOf(
  { x0, x1, y0, y1, h, pane, shop, from = 0 }: Tower & { from?: number },
  seed: number,
) {
  const random = randomFrom(seed)
  const [lit, dark, frames, sills]: Face[][] = [[], [], [], []]
  const [bottom, top] = [from + (shop ? 0.48 : 0.16), h - 0.22]
  const rows = Math.max(1, Math.round((top - bottom) / pane[1]))
  const cellH = (top - bottom) / rows
  const wall = (width: number, at: (s: number, z: number) => Point3) => {
    const columns = Math.round((width - 0.16) / pane[0])
    const cellW = (width - 0.16) / columns
    const hole = (s0: number, s1: number, z0: number, z1: number) => [
      at(s0, z1),
      at(s1, z1),
      at(s1, z0),
      at(s0, z0),
    ]
    for (let cell = 0; cell < rows * columns; cell += 1) {
      const s0 = 0.08 + ((cell % columns) + 0.24) * cellW
      const z0 = bottom + (Math.floor(cell / columns) + 0.22) * cellH
      const [s1, z1] = [s0 + 0.52 * cellW, z0 + 0.6 * cellH]
      const target = random() < 0.16 ? lit : dark
      target.push(hole(s0, s1, z0, z1))
      frames.push(hole(s0 - 0.018, s1 + 0.018, z0 - 0.018, z1 + 0.018))
      sills.push(hole(s0 - 0.03, s1 + 0.03, z0 - 0.035, z0 - 0.012))
    }
  }
  wall(x1 - x0, (s, z) => [x0 + s, y1, z])
  wall(y1 - y0, (s, z) => [x1, y0 + s, z])
  return { lit: toPath(lit), dark: toPath(dark), frames: toPath(frames), sills: toPath(sills) }
}

interface BlockProps {
  on: Footprint
  z?: number
  h: number
  paint: string
  /** Raio dos cantos. */
  radius?: number
  /** Beirada que sobra no alto. */
  cornice?: boolean
  /** Mureta em volta da laje. */
  parapet?: boolean
}

const outlineOf = ({ x0, x1, y0, y1 }: Footprint, radius: number) => ({
  place: placeAt((x0 + x1) / 2, (y0 + y1) / 2, 0),
  plan: {
    back: (x0 - x1) / 2,
    front: (x1 - x0) / 2,
    side: (y1 - y0) / 2,
    tail: radius,
    nose: radius,
  },
})

function Skins({ paint, skins }: { paint: string; skins: Skin[] }) {
  return (
    <g className={`city__body city__paint--${paint}`}>
      {skins.flatMap((skin, layer) =>
        skin.paths().map(({ name, d }) => <path key={`${layer} ${name}`} className={name} d={d} />),
      )}
    </g>
  )
}

/** Volume de cantos levemente curvos, como peça de maquete. */
function Block({ on, z = 0, h, paint, radius = 0.04, cornice, parapet }: BlockProps) {
  const { place, plan } = outlineOf(on, radius)
  const top = z + h
  const lip = cornice ? inset(plan, -0.035) : plan
  const [roof, rim, walls] = [new Skin(), new Skin(), new Skin()]
  if (parapet) {
    const inner = inset(lip, 0.09)
    roof.add('city__slab', ring(place, inner, top - 0.1))
    roof.loft([ring(place, inner, top), ring(place, inner, top - 0.1)], () => 'paint')
    rim.loft([ring(place, lip, top), ring(place, inner, top)], () => 'paint')
  } else {
    rim.loft([ring(place, lip, top - 0.02), ring(place, inset(lip, 0.02), top)], () => 'paint')
    rim.add('paint', ring(place, inset(lip, 0.02), top))
  }
  const edge = parapet ? top : top - 0.02
  walls.loft(
    cornice
      ? [
          ring(place, plan, z),
          ring(place, plan, top - 0.2),
          ring(place, lip, top - 0.16),
          ring(place, lip, edge),
        ]
      : [ring(place, plan, z), ring(place, plan, edge)],
    () => 'paint',
  )
  return <Skins paint={paint} skins={[roof, rim, walls]} />
}

/** Torre redonda: cada andar é uma faixa de vidro entre duas lajes. */
function RoundTower({ tower }: { tower: Tower }) {
  const { h, paint } = tower
  const { place, plan } = outlineOf(tower, (tower.x1 - tower.x0) / 2)
  const floors = Math.round(h / 0.34)
  const step = h / floors
  const glass = inset(plan, 0.06)
  const skins = Array.from({ length: floors }, (_, floor) => {
    const [low, high] = [floor * step, (floor + 1) * step]
    const band = new Skin()
    band.loft([ring(place, glass, low), ring(place, glass, high - 0.15)], () => 'city__pane')
    band.loft([ring(place, plan, high - 0.15), ring(place, plan, high)], () => 'paint')
    band.loft([ring(place, plan, high), ring(place, glass, high)], () => 'paint')
    return band
  })
  const lid = new Skin()
  lid.add('city__slab', ring(place, glass, h))
  return <Skins paint={paint} skins={[...skins, lid]} />
}

interface WindowsProps {
  on: Tower & { from?: number }
  seed: number
}

function Windows({ on, seed }: WindowsProps) {
  const { lit, dark, frames, sills } = windowsOf(on, seed)
  return (
    <>
      <path className="city__frame" d={frames} />
      <path className="city__pane" d={dark} />
      <path className="city__pane--lit" d={lit} />
      <path className="city__sill-line" d={sills} />
    </>
  )
}

/** Vitrine e toldo listrado no térreo, na face da esquerda. */
function Shop({ on: { x0, x1, y1 } }: { on: Footprint }) {
  const [from, to] = [x0 + 0.12, x1 - 0.12]
  const wall = (a: number, b: number, low: number, high: number): Face => [
    [a, y1, high],
    [b, y1, high],
    [b, y1, low],
    [a, y1, low],
  ]
  const count = 9
  const stripe = (index: number): Face => {
    const [a, b] = [index, index + 1].map((step) => from + ((to - from) * step) / count)
    return [
      [a, y1, 0.42],
      [b, y1, 0.42],
      [b, y1 + 0.1, 0.33],
      [b, y1 + 0.1, 0.29],
      [a, y1 + 0.1, 0.29],
      [a, y1 + 0.1, 0.33],
    ]
  }
  const stripes = Array.from({ length: count }, (_, index) => stripe(index))
  return (
    <>
      <path className="city__pane" d={toPath([wall(from, to - 0.3, 0.07, 0.34)])} />
      <path className="city__door" d={toPath([wall(to - 0.24, to, 0, 0.34)])} />
      <path className="city__awning" d={toPath(stripes.filter((_, index) => index % 2 === 0))} />
      <path className="city__awning--pale" d={toPath(stripes.filter((_, index) => index % 2))} />
    </>
  )
}

const shrink = ({ x0, x1, y0, y1 }: Footprint, by: number): Footprint => ({
  x0: x0 + by,
  x1: x1 - by,
  y0: y0 + by,
  y1: y1 - by,
})

function TowerShape({ tower, seed }: { tower: Tower; seed: number }) {
  const { x0, x1, y0, y1, h, paint, roof, round, shop } = tower
  if (round) return <RoundTower tower={tower} />
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2]
  if (roof === 'mast') {
    // Em degraus: o corpo, um recuo e o telhado em ponta com a antena.
    const waist = h * 0.76
    const upper = { ...tower, ...shrink(tower, 0.2) }
    const { place, plan } = outlineOf(shrink(tower, 0.24), 0.03)
    const cone = new Skin()
    cone.loft([ring(place, plan, h), ring(place, inset(plan, 0.47), h + 0.6)], () => 'paint')
    const tip = { x0: cx - 0.035, x1: cx + 0.035, y0: cy - 0.035, y1: cy + 0.035 }
    return (
      <>
        <Block on={tower} h={waist} paint={paint} cornice parapet />
        <WallShade on={tower} from={0} to={0.8} kind="foot" />
        <Windows on={{ ...tower, h: waist - 0.1 }} seed={seed} />
        <Block on={upper} z={waist - 0.1} h={h - waist + 0.1} paint={paint} cornice />
        <Windows on={{ ...upper, h, from: waist }} seed={seed + 1} />
        <Skins paint="clay" skins={[cone]} />
        <Block on={tip} z={h + 0.5} h={0.75} paint="cream" radius={0.03} />
      </>
    )
  }
  return (
    <>
      <Block on={tower} h={h} paint={paint} cornice parapet />
      <WallShade on={tower} from={0} to={Math.min(0.8, h)} kind="foot" />
      <Windows on={tower} seed={seed} />
      {shop && <Shop on={tower} />}
      {roof === 'deck' && (
        <Block
          on={{ x0: x0 + 0.3, x1: x0 + 1.05, y0: y0 + 0.3, y1: y0 + 1.1 }}
          z={h - 0.1}
          h={0.4}
          paint="cream"
          cornice
        />
      )}
      {/* Casa de máquinas e exaustor, em cantos diferentes de um prédio para o outro */}
      {!roof && (
        <>
          <Block
            on={{ x0: x0 + 0.24, x1: x0 + 0.56, y0: y0 + 0.24, y1: y0 + 0.6 }}
            z={h - 0.1}
            h={seed % 2 ? 0.28 : 0.2}
            paint={seed % 2 ? 'taupe' : 'cream'}
          />
          <Block
            on={{ x0: x1 - 0.42, x1: x1 - 0.24, y0: y0 + 0.3, y1: y0 + 0.48 }}
            z={h - 0.1}
            h={0.17}
            paint="slate"
            radius={0.09}
          />
        </>
      )}
    </>
  )
}

/* ---- Casas ---- */

/** Alto das portas e janelas: passa uma pessoa em pé, mais alta que um carro. */
const LINTEL = 0.38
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
  const hole = (at: typeof onLeft, s: number, size: number, sill = 0.18, head = LINTEL) => [
    at(s, head),
    at(s + size, head),
    at(s + size, sill),
    at(s, sill),
  ]
  return (
    <>
      <Faces className="city__wall" faces={[body[0], body[2], gable]} />
      <WallShade on={house} from={0} to={0.24} kind="foot" />
      <WallShade
        on={house}
        from={WALLS - 0.26}
        to={WALLS - 0.04}
        kind="eaves"
        sides={[ridge === 'x' ? 'left' : 'right']}
      />
      <path className="city__door" d={toPath([hole(onLeft, 0.14, 0.17, 0)])} />
      <path
        className="city__frame"
        d={toPath([
          hole(onLeft, 0.46, 0.26, 0.16, 0.4),
          hole(onRight, 0.12, 0.24, 0.16, 0.4),
          hole(onRight, 0.46, 0.24, 0.16, 0.4),
        ])}
      />
      <path className="city__pane" d={toPath([hole(onRight, 0.14, 0.2)])} />
      <path
        className={lit ? 'city__pane--lit' : 'city__pane'}
        d={toPath([hole(onLeft, 0.48, 0.22), hole(onRight, 0.48, 0.2)])}
      />
      {house.watcher && (
        <g className="person person--teal" transform={translate(onLeft(0.59, 0.18))}>
          <path className="person__shirt" d="M-4.6-1.8Q-4.2-6 0-5.2Q4.2-4 4.6 2.4Z" />
          <circle className="person__head" cy="-7.4" r="2.9" />
          <path className="person__hair" d="M-3-7A3 3 0 0 1 3-7.6Q.8-8.3-.4-9Q-1.4-7.6-3-7Z" />
        </g>
      )}
      <Faces
        className={house.roof ? `city__roof city__roof--${house.roof}` : 'city__roof'}
        faces={[roof[0], roof[2]]}
      />
      <Flat className="city__fascia" faces={[slab[0], slab[2], edge]} />
      {house.chimney && <Chimney place={place} long={long} wide={wide} />}
    </>
  )
}

/** Chaminé na água da frente, com o pé cortado na inclinação do telhado. */
function Chimney({ place, long, wide }: { place: Place; long: number; wide: number }) {
  // Quem olha vê a água do lado de y (cumeeira em x) ou a do lado de x (cumeeira em y).
  const front = place(0, 1, 0)[1] > place(0, 0, 0)[1] ? 1 : -1
  const [near, far] = [front * wide * 0.62, front * wide * 0.3]
  const [w0, w1] = [Math.min(near, far), Math.max(near, far)]
  const [l0, l1] = [-long * 0.62, -long * 0.62 + 0.15]
  const slope = (w: number) => WALLS + (wide - Math.abs(w)) * PITCH
  const top = slope(0) + 0.1
  const foot = [
    place(l0, w0, slope(w0)),
    place(l1, w0, slope(w0)),
    place(l1, w1, slope(w1)),
    place(l0, w1, slope(w1)),
  ]
  const lid = [place(l0, w0, top), place(l1, w0, top), place(l1, w1, top), place(l0, w1, top)]
  const sides = foot.map((corner, index) => {
    const next = (index + 1) % 4
    return [corner, foot[next], lid[next], lid[index]]
  })
  return <Faces className="city__wall city__chimney" faces={[...sides, lid]} />
}

/* ---- Vida no bairro ---- */

/** Altura da corda do varal. */
const ROPE = 0.56

function LaundryLine({ on: { x0, x1, y0 } }: { on: Footprint }) {
  // A roupa é desenhada de frente e deitada no plano da corda.
  const [dx, dy] = screen([1, 0, 0]).map((value) => round(value / UNIT))
  const origin = screen([x0, y0, ROPE])
  return (
    <>
      <Line className="laundry__post" from={[x0, y0, 0]} to={[x0, y0, ROPE + 0.04]} />
      <Line className="laundry__post" from={[x1, y0, 0]} to={[x1, y0, ROPE + 0.04]} />
      <g transform={`matrix(${dx} ${dy} 0 1 ${origin.join(' ')})`}>
        <Clothes length={x1 - x0} unit={UNIT} />
      </g>
    </>
  )
}

/* ---- Árvores ---- */

/** Copas diferentes, para as árvores não parecerem carimbadas: raio, altura e quanto afina. */
const CROWNS = [
  { radius: 0.3, low: 0.26, high: 0.98, taper: 0 },
  { radius: 0.27, low: 0.24, high: 1.08, taper: 0.28 },
  { radius: 0.32, low: 0.28, high: 0.92, taper: 0.08 },
]

/** Cores da folhagem, em CityScene.css: outono com um pouco de verde. */
const LEAVES = ['amber', 'teal', 'amber', 'olive', 'gold']
const leafOf = (index: number) => `city__leaf--${LEAVES[index % LEAVES.length]}`

/** Copa redonda, com tufos de folha sorteados por cima; a luz é a mesma dos prédios. */
function Crown({ seed }: { seed: number }) {
  const { radius, low, high, taper } = CROWNS[seed]
  const random = randomFrom(seed + 20)
  const middle = (low + high) / 2
  const tall = (high - low) / 2
  const at = (turn: number, lift: number, size = 1): Point3 => {
    const reach = radius * size * Math.cos(lift) * (1 - taper * Math.sin(lift))
    return [reach * Math.cos(turn), reach * Math.sin(turn), middle + tall * size * Math.sin(lift)]
  }
  const ball = new Skin()
  const levels = Array.from({ length: 9 }, (_, level) =>
    Array.from({ length: RING }, (_, index) =>
      at((index / RING) * 2 * Math.PI, ((level - 4) / 4.4) * (Math.PI / 2)),
    ),
  )
  ball.loft(levels, () => 'paint')
  ball.add('paint', levels[8])
  const tufts = new Skin()
  for (let index = 0; index < 130; index += 1) {
    const [turn, lift] = [random() * 2 * Math.PI, Math.asin(random() * 1.9 - 0.95)]
    const spread = 0.13 + random() * 0.1
    const [a, b, c, e] = [
      at(turn - spread, lift - spread * 0.4, 1.02),
      at(turn + spread * 0.3, lift - spread * 0.8, 1.05),
      at(turn + spread, lift + spread * 0.5, 1.03),
      at(turn - spread * 0.3, lift + spread, 1.04),
    ]
    // Cada tufo pende para um lado, e por isso pega um pouco mais ou menos de luz.
    const tilt = (random() - 0.5) * 0.07
    tufts.add('paint', [a, b, c, [e[0], e[1], e[2] + tilt]])
  }
  return [ball, tufts].flatMap((skin, layer) =>
    skin.paths().map(({ name, d }) => <path key={`${layer} ${name}`} className={name} d={d} />),
  )
}

function TreeSprites() {
  return CROWNS.map((_, seed) => (
    <Fragment key={seed}>
      <g id={`city-crown-${seed}`} className="city__body">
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
    const spot: Point3 = [index * 1.1 - 7.3, middle, -0.26 * size]
    return (
      <use
        key={index}
        className={leafOf(index * 3 + 1)}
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
  const roads = toPath([HIGHWAY, ...streets].map((road) => floor(road)))
  const bends = toPath(mouths.map(mouthShape))
  return (
    <>
      {/* A calçada é o contorno das ruas, alargado; embaixo dela aparece a altura do meio-fio. */}
      <path className="city__curb" d={roads + bends} transform="translate(0 3)" />
      <path className="city__sidewalk" d={roads + bends} />
      <path className="city__asphalt" d={roads} />
      <path className="city__asphalt" d={bends} />
      <path
        className="city__grit"
        d={toPath([...[HIGHWAY, ...streets].map((road) => floor(road)), ...mouths.map(mouthShape)])}
      />
      <path className="city__zebra" d={toPath(crossings.map((stripe) => floor(stripe)))} />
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

/** Quem joga: dois de cada lado e quem ficou no gol do fundo. */
const players: {
  at: readonly [x: number, y: number]
  flip?: boolean
  pose: Pose
  outfit: Outfit
}[] = [
  {
    at: [-5.14, -2.14],
    outfit: 'amber',
    pose: { legs: 'M-1.2-7L-2.6-.6M1.2-7L2.6-.6', arms: 'M-2.4-12.4L-5-16.6M2.4-12.4L5-16.6' },
  },
  {
    at: [-4.5, -2.45],
    outfit: 'teal',
    pose: {
      legs: 'M-.8-7L-3-4L-5.4-4.4M.8-7L2.8-3.8L2.6-.6',
      arms: 'M-2.4-12.2L-4.6-9.6M2.4-12.2L4.8-10.6',
    },
  },
  {
    at: [-4.05, -1.85],
    flip: true,
    outfit: 'cream',
    pose: { legs: 'M-.8-7L-1.6-.6M.8-7L4-4.6L6-3', arms: 'M-2.4-12.2L-5-11M2.4-12.2L4.4-9.4' },
  },
  { at: [-3.5, -2.6], outfit: 'cream', pose: WALKING },
  {
    at: [-3.18, -2.05],
    outfit: 'amber',
    pose: { legs: 'M-1.2-7L-2.4-.6M1.2-7L2.4-.6', arms: 'M-2.4-12.2L-5-9.4M2.4-12.2L5-9.4' },
  },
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
        {players.map(({ at: [x, y], flip, pose, outfit }, index) => (
          <g key={index} transform={`${translate([x, y, 0])} scale(${flip ? -1.15 : 1.15} 1.15)`}>
            <Person pose={pose} outfit={outfit} look={index} shorts />
          </g>
        ))}
        <circle className="city__ball" r="2" transform={translate([-4.16, -1.75, 0.04])} />
      </g>
      <polyline className="city__goal" points={goal(inner.x1)} />
    </>
  )
}

/** Terreno da maquete, até sumir na borda do desenho. */
function Ground() {
  return (
    <polygon
      className="city__ground"
      points={isoPoints([-30, -30, 0], [30, -30, 0], [30, 30, 0], [-30, 30, 0])}
    />
  )
}

/** Faixas de pedestre nas ruas do centro. */
const crossings = [
  ...[1.9, 8.7].flatMap((x) =>
    Array.from({ length: 5 }, (_, index) => ({
      x0: x + 0.06 + index * 0.145,
      x1: x + 0.14 + index * 0.145,
      y0: 3.98,
      y1: 4.3,
    })),
  ),
  ...[1.42, 2.86].flatMap((x) =>
    Array.from({ length: 5 }, (_, index) => ({
      x0: x,
      x1: x + 0.32,
      y0: 6.46 + index * 0.145,
      y1: 6.54 + index * 0.145,
    })),
  ),
]

/* ---- Calçada: postes e gente ---- */

function Lamp() {
  return (
    <g className="city__lamppost">
      <path d="M0 0V-46L-9-50" />
      <path className="city__bulb" d="M-13-50.5L-6-49" />
    </g>
  )
}

const outfits: Outfit[] = ['teal', 'clay', 'navy', 'cream', 'amber']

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

/** O sorteio das janelas não muda quando o bairro ganha um detalhe. */
const buildings = pieces.filter(
  ({ kind }) => !['laundry', 'abandoned', 'lamp', 'person'].includes(kind),
)

interface PieceShapeProps extends Motion, InTraffic {
  piece: Piece
  id: number
}

function PieceShape({ piece, id, moving, traffic }: PieceShapeProps) {
  switch (piece.kind) {
    case 'car':
      return <CarOnLane car={piece} moving={moving} traffic={traffic} />
    case 'abandoned':
      return (
        <g className="city__life" transform={translate([piece.x, piece.y, 0])}>
          <CarShape model="hatch" heading={piece.heading} paint="teal" braking={false} />
        </g>
      )
    case 'laundry':
      return (
        <g className="city__life">
          <LaundryLine on={piece} />
        </g>
      )
    case 'lamp':
    case 'person':
      return (
        <g className="city__life" transform={translate([piece.x, piece.y, 0])}>
          {piece.kind === 'lamp' ? (
            <Lamp />
          ) : (
            <g transform="scale(1.2)">
              <Person
                pose={id % 2 ? WALKING : STANDING}
                outfit={outfits[id % outfits.length]}
                look={id}
              />
            </g>
          )}
        </g>
      )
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
          <TowerShape tower={piece} seed={buildings.indexOf(piece)} />
        </Rising>
      )
    case 'tree':
      return (
        <g transform={`${translate([piece.x, piece.y, 0])} scale(${piece.size})`}>
          <use
            className={`city__tree ${leafOf(id)}`}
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
        <ShadeDefs />
        <BeamLight />
        <TreeSprites />
        <CarSprites moving={moving} />
      </defs>
      <Ground />
      <Field />
      <Roads />
      <GroundShadows />
      <MarkerRing traffic={traffic} />
      {pieces.map((piece, index) => (
        <PieceShape key={index} piece={piece} id={index} moving={moving} traffic={traffic} />
      ))}
    </svg>
  )
})
