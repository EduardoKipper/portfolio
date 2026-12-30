import { Fragment, memo, type CSSProperties, type ReactNode } from 'react'
import { PaperPattern } from '../components/PaperCut'
import { machineShapes } from './lineMachines'
import { DESK_PEOPLE, peopleShapes } from './linePeople'
import { groundLine, loft, propShapes } from './lineProps'
import {
  BELT,
  BELT_END,
  BELT_STEP,
  FRAME,
  GAP,
  ITEM_START,
  ITEM_STEP,
  LOFT,
  MACHINE_EXIT,
  PAPER_CUTS,
  SHEET_ITEM,
  deskSpots,
  lampSpots,
  stationX,
} from './lineView'
import type { Mark } from './story/pencil'
import './story/pencil.css'
import './ProductionLine.css'

/*
 * Linha de produção a lápis, vista de lado: cada resultado do site é uma estação, e a quantidade de
 * lâmpadas, mesas ou maços é o próprio número do resultado. A rolagem define --s (posição na linha,
 * em estações) e --cam (câmera); o CSS monta as peças a partir disso. As formas estão em
 * lineMachines, linePeople e lineProps; aqui elas só ocupam os lugares, como cópias.
 * Decorativa: os números e textos ficam na lista ao lado.
 */

export type StationKind = 'machine' | 'team' | 'stack'

export interface Station {
  kind: StationKind
  /** Quantas lâmpadas, mesas ou maços a estação tem. */
  amount: number
}

const vars = (values: Record<`--${string}`, number | string>) => values as CSSProperties
const move = (x: number, y: number) => `translate(${x} ${y})`

const Marks = ({ of }: { of: Mark[] }) =>
  of.map(({ name, d }, index) => <path key={index} className={name} d={d} />)

const shapes = { ...machineShapes, ...peopleShapes, ...propShapes }

/** O que cada estação usa: só vai para a página o que aparece nela. */
const usedBy: Record<StationKind, string[]> = {
  machine: [
    ...Object.keys(machineShapes).filter((name) => !name.startsWith('machine-')),
    'board-person',
    'parcel',
  ],
  team: ['desk', 'screen'],
  stack: ['bundle-1', 'bundle-2', 'bundle-3', 'chute', 'reach'],
}

interface CopyProps {
  of: string
  x?: number
  y?: number
  /** Tamanho; negativo na horizontal vira a peça para o outro lado. */
  scale?: number
  flip?: boolean
  className?: string
}

/** Cópia de uma peça desenhada em <defs>. */
function Copy({ of, x = 0, y = 0, scale = 1, flip = false, className }: CopyProps) {
  const size = scale === 1 && !flip ? '' : ` scale(${flip ? -scale : scale} ${scale})`
  return <use className={className} href={`#line-${of}`} transform={move(x, y) + size} />
}

/** Peça que desce e encaixa quando a rolagem chega em `at` (fração da montagem da estação). */
function Part({ at, children }: { at: number; children: ReactNode }) {
  return (
    <g className="line__part" style={vars({ '--at': at })}>
      {children}
    </g>
  )
}

/** Máquina sobre a esteira: a primeira recebe papéis soltos; de todas saem caixas. */
function Machine({ x, amount, first }: { x: number; amount: number; first: boolean }) {
  const lamps = lampSpots(amount)
  return (
    <g transform={move(x, 0)}>
      <Part at={0}>
        <Copy of={first ? 'machine-funnel' : 'machine-tower'} />
        <Copy of="mouth" className="line__mouth" />
        <Copy of="belt-start" />
        {lamps.map(({ x: left, y, size }, index) => (
          <Copy key={index} of="lamp-off" x={left} y={y} scale={size / 10} />
        ))}
        <g transform={move(30, -124)}>
          <g className="line__gear">
            <Copy of="gear-big" />
          </g>
        </g>
        <g transform={move(-14, -86)}>
          <g className="line__gear line__gear--small">
            <Copy of="gear-small" />
          </g>
        </g>
        <g transform={move(28, -196)}>
          <g className="line__needle">
            <Copy of="needle" />
          </g>
        </g>
        <g transform={move(-68, -34)}>
          <g className="line__gear line__gear--crank">
            <Copy of="crank" />
          </g>
        </g>
      </Part>
      {lamps.map(({ x: left, y, size }, index) => (
        <g key={index} className="line__light" style={vars({ '--at': index / amount })}>
          <Copy of="lamp" x={left} y={y} scale={size / 10} />
        </g>
      ))}
      <Part at={0.2}>
        <Copy of="board-person" x={-212} y={14} />
      </Part>
    </g>
  )
}

/** Equipe numa passarela sobre a esteira: cada pessoa com a mesa dela, e as telas acendem. */
function Team({ x, amount }: { x: number; amount: number }) {
  const { floors, scale, spots, width } = deskSpots(amount)
  const frame = loft(width, floors)
  return (
    <g transform={move(x, 0)}>
      <Part at={0}>
        <g className="line__fixed">
          <Marks of={frame} />
        </g>
      </Part>
      {spots.map((spot, index) => {
        const at = 0.1 + (index / amount) * 0.45
        return (
          <g
            key={index}
            className="line__desk"
            transform={`${move(spot.x - 34 * scale, spot.y - 4)} scale(${scale})`}
          >
            <Part at={at}>
              <Copy of="desk" />
            </Part>
            <g className="line__light" style={vars({ '--at': index / amount })}>
              <Copy of="screen" />
            </g>
            <Part at={at + 0.06}>
              <Copy of={DESK_PEOPLE[index % DESK_PEOPLE.length]} />
            </Part>
          </g>
        )
      })}
    </g>
  )
}

/** Parte da pilha que ainda está lá quando a estação termina. */
const LEFT_OVER = 0.35
const STACK_WIDTH = 372
const CHUTE_X = 134

/** Pilha de maços e pastas: de cima para baixo, cada um escorrega para a bandeja da esteira. */
function Stack({ x, amount }: { x: number; amount: number }) {
  const step = Math.min(17, 190 / amount)
  const leaving = amount - Math.floor(amount * LEFT_OVER)
  const frame = loft(STACK_WIDTH, 1)
  return (
    <g transform={move(x, 0)}>
      <Part at={0}>
        <g className="line__fixed">
          <Marks of={frame} />
        </g>
      </Part>
      <g className="line__part" style={vars({ '--at': 0.15 })}>
        {Array.from({ length: amount }, (_, index) => {
          const order = amount - 1 - index
          const [shift, turn] = [((index * 37) % 17) - 8, ((index * 23) % 7) - 3]
          const height = index * step
          return (
            <g key={index} transform={move(0, Math.round(LOFT - 2 - height))}>
              <g
                className="line__slab"
                style={
                  order < leaving
                    ? vars({ '--at': order / leaving, '--dy': Math.round(height - 40) })
                    : undefined
                }
              >
                <use
                  href={`#line-bundle-${[1, 2, 3, 1, 2][(index * 3) % 5]}`}
                  transform={`${move(shift, 0)} rotate(${turn * 0.6})`}
                />
              </g>
            </g>
          )
        })}
      </g>
      <Part at={0.3}>
        <Copy of="chute" x={CHUTE_X} y={LOFT - 9} />
        <Copy of="reach" x={-104} y={LOFT - 3} />
      </Part>
    </g>
  )
}

/** Metade da largura de um item: o trecho só acaba quando ele já está atrás da máquina. */
const ITEM_HALF = 40

interface RunProps {
  start: number
  end: number
  stationCount: number
  children: (index: number) => ReactNode
}

/** Itens que passam por um trecho, de `start` a `end` (o centro das máquinas). */
function Run({ start, end, stationCount, children }: RunProps) {
  const farthest = stationCount * GAP
  const length = Math.floor((farthest + 900) / ITEM_STEP) + 1
  return Array.from({ length }, (_, index) => ({ index, from: ITEM_START - index * ITEM_STEP }))
    .filter(({ from }) => from + farthest > start && from - GAP < end)
    .map(({ index, from }) => (
      <g key={index} className="line__item" style={vars({ '--from': from })}>
        {children(index)}
      </g>
    ))
}

/** Trecho depois de uma máquina. O recorte começa na boca: o que ainda está dentro não aparece. */
function ParcelRun({ start, end, stationCount }: Omit<RunProps, 'children'>) {
  const exit = start + MACHINE_EXIT
  const clip = `line-exit-${start}`
  return (
    <>
      <clipPath id={clip}>
        <rect x={exit} y={BELT - 70} width={end - exit + ITEM_HALF} height={80} />
      </clipPath>
      <g
        className="line__run"
        clipPath={`url(#${clip})`}
        style={vars({ '--start': start, '--end': end })}
      >
        <Run start={start} end={end} stationCount={stationCount}>
          {() => <Copy of="parcel" y={BELT - 1} />}
        </Run>
      </g>
    </>
  )
}

export const ProductionLine = memo(function ProductionLine({ stations }: { stations: Station[] }) {
  const count = stations.length
  const last = stationX(count - 1)
  // Sobra dos dois lados para uma janela larga e baixa, em que o desenho encolhe.
  const lineEnd = last + 1900
  const lineStart = -1900
  const beltEnd = last + BELT_END
  const machines = stations.flatMap(({ kind, amount }, index) =>
    kind === 'machine' ? [{ index, amount, x: stationX(index) }] : [],
  )
  const people = stations.flatMap(({ kind, amount }) => (kind === 'team' ? [amount] : []))
  const used = new Set([
    'belt-1',
    'belt-2',
    'belt-end',
    'paper-1',
    'paper-2',
    'paper-3',
    'plant',
    'clock',
    'board',
    ...stations.flatMap(({ kind }) => usedBy[kind]),
    ...(machines.length > 0 ? ['machine-funnel'] : []),
    ...(machines.length > 1 ? ['machine-tower'] : []),
    ...DESK_PEOPLE.slice(0, Math.max(0, ...people)),
  ])
  const ground = groundLine(lineStart, lineEnd)

  return (
    <svg
      className="line__svg pencil"
      viewBox={`${FRAME.left} ${FRAME.top} ${FRAME.w} ${FRAME.h}`}
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
      style={vars({ '--gap': GAP })}
    >
      <g className="line__camera">
        <g className="line__world">
          <defs>
            <PaperPattern id="line-paper" tile={300} />
            {[...used].map((name) => (
              <g key={name} id={`line-${name}`}>
                <Marks of={shapes[name]} />
              </g>
            ))}
          </defs>

          <g className="line__fixed">
            <Marks of={ground} />
          </g>
          {/* Na parede, entre uma estação e outra: mais longe, ela anda mais devagar que a linha */}
          <g className="line__wall">
            {stations.map((_, index) => (
              <g key={index} className="line__hung" style={vars({ '--x': stationX(index) })}>
                <polygon points={PAPER_CUTS[index % PAPER_CUTS.length]} fill="url(#line-paper)" />
              </g>
            ))}
            {stations.map((_, index) => (
              <g
                key={index}
                className="line__hung"
                style={vars({ '--x': stationX(index) + GAP / 2 - 10 })}
              >
                <Copy of={index % 2 === 0 ? 'clock' : 'board'} y={index % 2 === 0 ? -330 : -290} />
              </g>
            ))}
          </g>

          {stations.map(({ kind, amount }, index) => (
            <g key={index} className="line__station" style={vars({ '--i': index })}>
              {kind === 'team' && <Team x={stationX(index)} amount={amount} />}
              {kind === 'stack' && <Stack x={stationX(index)} amount={amount} />}
            </g>
          ))}

          {/* Do fim para o começo, para o último módulo acabar onde as caixas caem */}
          {Array.from({ length: Math.ceil((beltEnd - lineStart) / BELT_STEP) }, (_, index) => (
            <Copy
              key={index}
              of={`belt-${1 + (index % 2)}`}
              x={Math.round(beltEnd) - (index + 1) * BELT_STEP}
            />
          ))}
          <Copy of="belt-end" x={Math.round(beltEnd)} />

          {stations.map((_, index) => (
            <Copy
              key={index}
              of="plant"
              x={stationX(index) - GAP / 2 + 62}
              y={16}
              scale={0.88}
              flip={index % 2 === 1}
            />
          ))}

          {/* Papéis soltos, até a primeira máquina */}
          <g
            className="line__run"
            style={vars({ '--start': -10000, '--end': machines[0]?.x ?? beltEnd })}
          >
            <Run start={-10000} end={machines[0]?.x ?? beltEnd} stationCount={count}>
              {(index) => (
                <Copy
                  of={`paper-${1 + (index % 3)}`}
                  y={BELT - 1}
                  className={index === SHEET_ITEM ? 'line__landing' : undefined}
                />
              )}
            </Run>
          </g>

          {/*
           * Da esquerda para a direita: cada máquina e, depois dela, o trecho que sai dela. Assim a
           * próxima máquina cobre as caixas que entram nela, em vez de elas passarem por cima.
           */}
          {machines.map(({ index, amount, x }, order) => (
            <Fragment key={index}>
              <g className="line__station" style={vars({ '--i': index })}>
                <Machine x={x} amount={amount} first={order === 0} />
              </g>
              <ParcelRun
                start={x}
                end={machines[order + 1]?.x ?? beltEnd + 20}
                stationCount={count}
              />
            </Fragment>
          ))}
        </g>
      </g>
    </svg>
  )
})
