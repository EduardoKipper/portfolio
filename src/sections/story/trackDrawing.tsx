import { memo } from 'react'
import { sketch, type Dot, type Mark } from './pencil'
import {
  circuits,
  cornersAlong,
  courseAt,
  grandstand,
  round,
  SEAT,
  toTheRight,
  type CircuitName,
  type Course,
  type Point,
} from './trackCourse'
import { place, TRAIL } from './trackDriver'
import { planOf, TREAD } from './trackLap'
import {
  boards,
  car as carMarks,
  GRAVEL,
  HATCH,
  HATCH_ANGLE,
  hatch,
  longLine,
  pebbles,
  simplify,
  tree,
} from './trackShapes'
import './pencil.css'

/** Largura da zebra, por fora da borda, e da faixa de papel que faz de linha branca. */
const KERB = 9
const WHITE = 3
const EDGE_SCALE = 1.6

const dot = ({ x, y }: Point): Dot => [x, y]
/** Números inteiros bastam numa folha deste tamanho. */
const written = (points: Point[]) =>
  `M${points.map(({ x, y }) => `${Math.round(x)} ${Math.round(y)}`).join('L')}`

function Marks({ marks }: { marks: Mark[] }) {
  return marks.map(({ name, d }, index) => <path key={index} className={name} d={d} />)
}

/** Zebras por dentro de cada curva e, quando ela abre numa reta, também por fora, na saída. */
function layKerbs(course: Course, road: number) {
  const offset = road / 2 + KERB / 2
  return course.legs.flatMap((leg, index) => {
    if (!leg.radius || Math.abs(leg.radius) > 250) return []
    const side = Math.sign(leg.radius)
    const end = leg.at + leg.length
    const next = course.legs[(index + 1) % course.legs.length]
    const kerbs = [{ from: leg.at + leg.length * 0.12, to: end - leg.length * 0.04, side }]
    if (!next.radius && next.length > 100) {
      kerbs.push({ from: end - leg.length * 0.22, to: end + road * 0.9, side: -side })
    }
    return kerbs.map(({ from, to, side }) => ({
      d: written(cornersAlong(course, from, to, side * offset)),
      rim: cornersAlong(course, from, to, side * (offset + KERB / 2)).map(dot),
      // Número ímpar de blocos: a zebra começa e termina em laranja.
      blocks: 2 * Math.round((to - from) / 28) + 1,
    }))
  })
}

/** Caixas de brita por fora das curvas fechadas, com a barreira de pneus no fim delas. */
function layGravel(course: Course, road: number, width: number) {
  return course.legs.flatMap(({ at, length, radius }, index) => {
    if (radius >= 0 || radius < -250) return []
    const [from, to] = [at - 50, at + length + 70]
    const inner = road / 2 + 12
    // Logo depois de uma curva para o outro lado, os pneus esbarrariam nos dela.
    const isChicane = course.legs[index - 1]?.radius > 0
    const rim = [
      toTheRight(courseAt(course, from), inner),
      ...cornersAlong(course, from + 38, to - 38, inner + 36),
      toTheRight(courseAt(course, to), inner),
    ]
    return {
      shape: `${written([...cornersAlong(course, from, to, inner), ...rim.slice(1, -1).reverse()])}z`,
      rim: sketch(40 + index, (pencil) => pencil.line(rim.map(dot), { faint: true }), width),
      tyres: written(
        cornersAlong(
          course,
          at + length * (isChicane ? 0.35 : 0.1),
          at + length * 0.88,
          inner + 42,
        ),
      ),
    }
  })
}

/** Trecho hachurado das curvas, com as pontas cortadas na direção dos riscos: nenhum sai pela metade. */
function hatchBends(course: Course, half: number): string {
  const slope = Math.tan(HATCH_ANGLE)
  /** Onde o risco que sai da borda esquerda, nessa altura da volta, chega à direita. */
  const across = (start: number) => {
    const from = toTheRight(courseAt(course, start), -half)
    const miss = (end: number) => {
      const { x, y } = toTheRight(courseAt(course, end), half)
      return Math.abs(y - from.y - slope * (x - from.x))
    }
    const ends = Array.from({ length: 37 }, (_, index) => start + (index - 18) * 4)
    return ends.reduce((best, end) => (miss(end) < miss(best) ? end : best))
  }
  return course.legs
    .filter(({ radius }) => radius && Math.abs(radius) < 250)
    .map(({ at, length }) => {
      const [from, to] = [at - 12, at + length + 12]
      const left = cornersAlong(course, from, to, -half)
      const right = cornersAlong(course, across(from), across(to), half)
      return `${written([...left, ...right.reverse()])}z`
    })
    .join('')
}

/** Linha de chegada quadriculada: só os quadrados escuros. */
function chequers(road: number): Dot[][] {
  const size = road / 8
  return Array.from({ length: 24 }, (_, index) => [index % 3, Math.floor(index / 3)])
    .filter(([column, row]) => (column + row) % 2 === 0)
    .map(([column, row]) => {
      const [x, y] = [column * size, row * size - road / 2]
      return [
        [x, y],
        [x + size, y],
        [x + size, y + size],
        [x, y + size],
      ]
    })
}

/** Vagas do grid, em zigue-zague até onde a reta alcança. O carro para na primeira. */
function gridBoxes(road: number, car: number, room: number): Dot[][] {
  const step = car * 0.66
  return Array.from({ length: Math.floor((room - car * 0.3) / step) }, (_, slot) => {
    const [front, y] = [-8 - slot * step, (slot % 2 ? -1 : 1) * road * 0.25]
    const [back, half] = [front - car * 0.22, car * 0.23]
    return [
      [back, y - half],
      [front, y - half],
      [front, y + half],
      [back, y + half],
    ]
  })
}

/** O que a mão risca uma vez em cada circuito. */
function sketchRoad(name: CircuitName) {
  const { road, car } = circuits[name]
  const { course } = planOf(name)
  const width = name === 'compact' ? 3 : 2.3
  const kerbs = layKerbs(course, road)
  const gravel = layGravel(course, road, width)
  const stand = grandstand(course, road)
  const lastStraight = course.legs[course.legs.length - 1]
  const rowAt = (offset: number) => cornersAlong(course, stand.from, stand.to, offset).map(dot)
  const [front, back] = [stand.rows[0].offset - 8, stand.rows[stand.rows.length - 1].offset + 8]
  /** Faixa da arquibancada entre duas distâncias da pista. */
  const strip = (near: number, far: number) => [...rowAt(near), ...rowAt(far).reverse()]

  return {
    kerbs,
    gravel,
    stand,
    ground: sketch(
      31,
      (pencil) => {
        kerbs.forEach(({ rim }) => pencil.line(rim, { weight: 0.8 }))
      },
      width,
    ),
    /** A sombra cai para fora da pista, atrás da última fileira. */
    seats: sketch(
      32,
      (pencil) => {
        pencil.plane(strip(back, back + 20), 2, { edge: 0, angle: 0.9 })
        pencil.plane(strip(front, back), 0, { edge: 1.1 })
        stand.rows
          .slice(1)
          .forEach(({ offset }) => pencil.line(rowAt(offset - SEAT / 2), { weight: 0.5 }))
      },
      width,
    ),
    /** Desenhadas menores e ampliadas (EDGE_SCALE): numa linha comprida, a mão treme mais devagar. */
    edges: sketch(
      33,
      (pencil) => {
        for (const side of [-1, 1]) {
          const border = cornersAlong(course, 0, course.length, (side * road) / 2)
          longLine(
            pencil,
            border.map(({ x, y }) => [x / EDGE_SCALE, y / EDGE_SCALE]),
            { strong: true, weight: 0.72 },
          )
        }
      },
      width / EDGE_SCALE,
    ),
    /** Desenhado na origem, na direção da reta. */
    grid: sketch(
      34,
      (pencil) => {
        gridBoxes(road, car, lastStraight.length).forEach((box) => pencil.line(box))
        const line = (3 * road) / 8
        pencil.plane(
          [
            [0, -road / 2],
            [line, -road / 2],
            [line, road / 2],
            [0, road / 2],
          ],
          0,
          { edge: 0.8 },
        )
        chequers(road).forEach((square) => pencil.plane(square, 4))
      },
      width,
    ),
  }
}

/** Onde ficam as placas de frenagem, por dentro da pista, no fim de uma reta que corre para a direita. */
function placeBoards(name: CircuitName) {
  const { road, line } = circuits[name]
  const { length } = planOf(name).course.legs[0]
  const isCompact = name === 'compact'
  return boards.slice(isCompact ? 1 : 0).map(({ name: board }, index, all) => ({
    board,
    x: round(line.x + length - (all.length - 1 - index) * (isCompact ? 62 : 118) - 30),
    y: line.y - road / 2 - (isCompact ? 16 : 14),
  }))
}

/** As duas cabeças laranja, uma maior e outra menor, são um pai e um filho vendo a corrida. */
function Crowd({ course, stand }: { course: Course; stand: ReturnType<typeof grandstand> }) {
  const [father, son] = stand.rows[1].seats
    .slice(5)
    .map(({ x, y }) => ({ cx: round(x), cy: round(y) }))
  return (
    <>
      {stand.rows.map(({ offset }, index) => {
        const d = written(cornersAlong(course, stand.from, stand.to, offset))
        const seats = { d, strokeDashoffset: -index * 5 * SEAT }
        return (
          <g key={offset}>
            <path className="track__shoulders" {...seats} />
            <path className="track__heads" {...seats} />
          </g>
        )
      })}
      <circle className="track__fans" {...father} r="4.4" />
      <circle className="track__fans" {...son} r="3.3" />
    </>
  )
}

/** O que fica parado. Uma volta nova não muda o desenho, então o React só o monta uma vez. */
const Road = memo(function Road({ name }: { name: CircuitName }) {
  const { width, height, road, car } = circuits[name]
  const { course, line, poseAt, trees } = planOf(name)
  const { kerbs, gravel, stand, ground, seats, edges, grid } = sketchRoad(name)
  const axis = `${written(cornersAlong(course, 0, course.length).slice(0, -1))}z`
  /** Por onde passam os pneus de um lado do carro, ou o meio dele, na linha de corrida. */
  const driven = (side: number) => {
    const wheels = Array.from({ length: 120 }, (_, index) =>
      dot(toTheRight(poseAt((index * line.length) / 120), side * car * TREAD)),
    )
    return `${written(simplify(wheels, 1.8).map(([x, y]) => ({ x, y })))}z`
  }

  return (
    <svg
      className="track__road pencil"
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      {gravel.map(({ shape, rim, tyres }) => (
        <g key={shape}>
          <path d={shape} fill="url(#track-gravel)" />
          <Marks marks={rim} />
          <path className="track__tyres" d={tyres} />
          <path className="track__tyres track__tyres--hole" d={tyres} />
        </g>
      ))}
      {kerbs.map(({ d, blocks }) => (
        <g key={d} strokeWidth={KERB}>
          <path className="track__kerb" d={d} />
          <path className="track__kerb track__kerb--orange" d={d} pathLength={blocks} />
        </g>
      ))}
      <Marks marks={ground} />
      <Marks marks={seats} />
      <Crowd course={course} stand={stand} />
      {trees.map(({ x, y }, index) => (
        <use
          key={`${x} ${y}`}
          href="#track-tree"
          transform={`translate(${x} ${y}) scale(${[1, 0.8, 0.9][index % 3]})`}
        />
      ))}

      <path className="track__asphalt" d={axis} strokeWidth={road - 2 * WHITE} />
      <path d={hatchBends(course, road / 2 - WHITE)} fill="url(#track-hatch)" />
      <path className="track__rubber" d={driven(0)} strokeWidth={round(car * 0.5)} />
      <path className="track__treads" d={driven(-1) + driven(1)} />
      <g transform={`scale(${EDGE_SCALE})`}>
        <Marks marks={edges} />
      </g>

      <g transform={place(courseAt(course, 0))}>
        <Marks marks={grid} />
      </g>
      {placeBoards(name).map(({ board, x, y }) => (
        <use key={board} href={`#track-board-${board}`} x={x} y={y} />
      ))}
    </svg>
  )
})

/** O que muda: marcas, riscos de velocidade e o carro. O motorista (trackDriver) os conduz. */
const Traffic = memo(function Traffic({ name }: { name: CircuitName }) {
  const { car } = circuits[name]
  const { poseAt, start } = planOf(name)

  return (
    <>
      <g className="track__marks" />
      <g className="track__trail">
        {Array.from({ length: TRAIL.layers }, (_, layer) => (
          <path key={layer} />
        ))}
      </g>
      <g className="track__car" transform={place(poseAt(start))}>
        <g transform={`scale(${car / 200})`}>
          <path className="track__brake" d="M-82-31h-34M-80-24h-52M-82 24h-46M-80 32h-30" />
          <use href="#track-car" />
          {/* Vapor do motor, quando ele para fora da pista */}
          <path
            className="track__steam"
            d="M-46-6l-15-9-3-15 11-10 15 5 1 13-12 5-9-11 6-19 16-7 15 9 0 14-13 5-9-12 7-20 18-7 13 11"
          />
          <path className="track__flash" d="M116-16l26-9M118 0h32M116 16l26 9" />
        </g>
      </g>
      <g className="track__smoke" />
    </>
  )
})

/** Peças comuns aos três circuitos, desenhadas uma vez só na página. */
export const Pieces = memo(function Pieces() {
  return (
    <svg className="track__pieces pencil" aria-hidden="true" focusable="false">
      <defs>
        <pattern
          id="track-hatch"
          {...HATCH}
          patternUnits="userSpaceOnUse"
          patternTransform={`rotate(${round((HATCH_ANGLE * 180) / Math.PI)})`}
        >
          <path className="track__strokes" d={hatch} />
        </pattern>
        <pattern
          id="track-gravel"
          width={GRAVEL}
          height={GRAVEL}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(17)"
        >
          <rect className="track__sheet" width={GRAVEL} height={GRAVEL} />
          <path className="track__pebbles" d={pebbles(34, 1)} />
          <path className="track__pebbles track__pebbles--big" d={pebbles(9, 60)} />
        </pattern>
        <g id="track-tree">
          <Marks marks={tree} />
        </g>
        <g id="track-car" className="track__body">
          <Marks marks={carMarks} />
        </g>
        {boards.map(({ name, marks }) => (
          <g key={name} id={`track-board-${name}`}>
            <Marks marks={marks} />
          </g>
        ))}
      </defs>
    </svg>
  )
})

export function Circuit({ name }: { name: CircuitName }) {
  const { width, height } = circuits[name]
  return (
    <div className={`track__circuit track__circuit--${name}`}>
      <Road name={name} />
      {/* Num SVG à parte, para a pista não ser repintada a cada quadro. */}
      <svg
        className="track__traffic pencil"
        data-circuit={name}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        focusable="false"
      >
        <Traffic name={name} />
      </svg>
    </div>
  )
}
