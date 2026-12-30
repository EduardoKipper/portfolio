import {
  memo,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react'
import arrow from '../../cursor/arrow-lit.svg'
import {
  cars,
  lanes,
  markerSpot,
  pieces,
  poseAt,
  type Car,
  type Piece,
  type Prop,
  type Stretch,
} from './cityPlan'
import { brakeOf, bridge, bridgePlan, carShapes, ground, propShapes, roads } from './cityShapes'
import type { Look, Traffic } from './cityTraffic'
import { VIEW, courseOf, leanOf, project } from './cityView'
import type { Mark } from './pencil'
import './pencil.css'

/*
 * Desenho da cidade a lápis: chão, ruas e, por cima, as peças da planta de trás para a frente.
 * Decorativo; a legenda da cena conta o que ele mostra.
 */

const round = (value: number, places = 3) => Number(value.toFixed(places))

const vars = (values: Record<`--${string}`, number>) =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [name, round(value)]),
  ) as CSSProperties

const place = (x: number, y: number) =>
  `translate(${project(x, y)
    .map((value) => round(value, 1))
    .join(' ')})`

const Marks = ({ of }: { of: Mark[] }) =>
  of.map(({ name, d }, index) => <path key={index} className={name} d={d} />)

/* ---- Carros ---- */

const isFree = ({ lane }: Car) => lane === 'back' || lane === 'backFast'
const shapeId = (car: Car) => `city-${isFree(car) ? 'free' : 'queue'}-${car.model}`
const spriteId = (car: Car, { heading }: Stretch) => `${shapeId(car)}-${heading}`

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

/** Um desenho por modelo e, em cada direção, uma cópia inclinada dele. */
function CarSprites({ moving }: Motion) {
  const sprites = new Map<string, ReactNode>()
  for (const car of cars) {
    const id = shapeId(car)
    sprites.set(
      id,
      <g key={id} id={id}>
        <Marks of={carShapes[id.replace('city-', '')]} />
      </g>,
    )
    for (const stretch of route(car, moving)) {
      const turned = spriteId(car, stretch)
      sprites.set(
        turned,
        <g key={turned} id={turned} transform={leanOf(stretch.heading)}>
          <use href={`#${id}`} />
          <path className="city__brake" d={brakeOf(car.model)} />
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
const isBraking = (look: Look) => typeof look !== 'string' && look.braking

/**
 * Carro andando depois de uma flechada. Lugar e inclinação mudam a cada quadro e vão direto para o
 * desenho; o React só entra quando ele pisa no freio.
 */
function MovingCar({ car, traffic }: InTraffic & { car: Car }) {
  const group = useRef<SVGGElement>(null)
  const braking = useLook(traffic, car, isBraking)
  useLayoutEffect(() => {
    const move = () => {
      const look = traffic.lookOf(car)
      if (typeof look === 'string') return
      group.current?.setAttribute('transform', `${place(look.x, look.y)} ${leanOf(look.heading)}`)
    }
    move()
    return traffic.subscribe(move)
  }, [car, traffic])

  return (
    <g ref={group} className="city__car city__car--moving">
      <use href={`#${shapeId(car)}`} />
      <path
        className={braking ? 'city__brake' : 'city__brake city__brake--off'}
        d={brakeOf(car.model)}
      />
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
        const { from, to, heading } = stretch
        const at = index === 0 ? car.stop : from
        const { x, y } = poseAt([stretch], at)
        const [cx, cy] = project(x, y)
        const [dx, dy] = courseOf(heading)
        return (
          <use
            key={from}
            className={index === 0 ? 'city__pose' : 'city__pose city__pose--passing'}
            href={`#${spriteId(car, stretch)}`}
            x={round(cx, 1)}
            y={round(cy, 1)}
            style={vars({ '--at': at, '--from': from, '--to': to, '--dx': -dx, '--dy': -dy })}
          />
        )
      })}
    </g>
  )
}

/* ---- Marcador ---- */

const useShots = (traffic: Traffic) =>
  useSyncExternalStore(traffic.subscribe, traffic.shots, () => 0)

const [markerX, markerY] = project(...markerSpot)
const circle = { cx: round(markerX, 1), cy: round(markerY, 1), rx: 40, ry: 13 }

function MarkerRing({ traffic }: InTraffic) {
  return (
    <g className="city__ring">
      <ellipse key={useShots(traffic)} className="city__pulse" {...circle} />
      <ellipse className="city__circle" {...circle} />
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
    <g transform={place(...markerSpot)}>
      <g className="city__pin">
        <path className="city__pin-stem" d="M-1.5-84h3v84h-3z" />
        <g className="city__pin-head">
          <path d="M0-76L-15-99L-27-117L-28-137L-16-153L3-158L20-150L29-134L26-114L14-97Z" />
          <path
            className="city__pin-mark"
            d="M-4-146l8 1l-2 22h-4.500zM-4-116l4-3l4 3l-1 5l-6 0z"
          />
          <path className="city__pin-check" d="M12.5-128L4-118L-12-137" />
        </g>
      </g>
      {shots > 0 && (
        <image key={shots} className="city__arrow" href={arrow} width="32" height="32" />
      )}
    </g>
  )
}

/* ---- Cena ---- */

/** A onda da entrada corre da esquerda para a direita. */
const wave = ({ x, y }: Prop) => project(x, y)[0] / VIEW.w

interface PieceShapeProps extends Motion, InTraffic {
  piece: Piece
}

function PieceShape({ piece, moving, traffic }: PieceShapeProps) {
  if (piece.kind === 'car') return <CarOnLane car={piece} moving={moving} traffic={traffic} />
  if (piece.kind === 'marker') return <MarkerPin traffic={traffic} />
  return (
    <g transform={`${place(piece.x, piece.y)} scale(${piece.size})`}>
      <use
        className="city__rise"
        href={`#city-${piece.shape}`}
        style={vars({ '--wave': wave(piece) })}
      />
    </g>
  )
}

export const CityDrawing = memo(function CityDrawing({ moving, traffic }: Motion & InTraffic) {
  return (
    <svg
      className="city__svg pencil"
      viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {Object.entries(propShapes).map(([name, marks]) => (
          <g key={name} id={`city-${name}`}>
            <Marks of={marks} />
          </g>
        ))}
        <CarSprites moving={moving} />
      </defs>
      <Marks of={ground} />
      {/* A segunda saída só existe depois da flechada: primeiro o risco do plano, depois a ponte. */}
      <g className="city__opening city__opening--plan">
        <Marks of={bridgePlan} />
      </g>
      <g className="city__opening city__opening--bridge">
        <Marks of={bridge} />
      </g>
      <g className="city__roads">
        <Marks of={roads} />
      </g>
      <MarkerRing traffic={traffic} />
      {pieces.map((piece, index) => (
        <PieceShape key={index} piece={piece} moving={moving} traffic={traffic} />
      ))}
    </svg>
  )
})
