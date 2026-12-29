import { memo, type CSSProperties } from 'react'
import {
  circuits,
  courseAt,
  grandstand,
  pathAlong,
  round,
  SEAT,
  toTheRight,
  type CircuitName,
  type Course,
  type Path,
} from './trackCourse'
import { place, TRAIL } from './trackDriver'
import { planOf } from './trackLap'

/** Largura da linha branca e da zebra, por fora do asfalto. */
const EDGE = 2.4
const KERB = 9

/** Zebras por dentro de cada curva e, quando ela abre numa reta, também por fora, na saída. */
function layKerbs(course: Course, road: number): Path[] {
  const offset = road / 2 + EDGE + KERB / 2
  return course.legs.flatMap((leg, index) => {
    if (!leg.radius || Math.abs(leg.radius) > 250) return []
    const inside = Math.sign(leg.radius) * offset
    const end = leg.at + leg.length
    const next = course.legs[(index + 1) % course.legs.length]
    const kerbs = [pathAlong(course, leg.at + leg.length * 0.12, end - leg.length * 0.04, inside)]
    if (!next.radius && next.length > 100) {
      kerbs.push(pathAlong(course, end - leg.length * 0.22, end + road * 0.9, -inside))
    }
    return kerbs
  })
}

/** Caixas de brita por fora das curvas fechadas, com as linhas do rastelo acompanhando a pista. */
function layGravel(course: Course, road: number): { shape: string; furrows: string }[] {
  return course.legs.flatMap(({ at, length, radius }) => {
    if (radius >= 0 || radius < -250) return []
    const [from, to] = [at - 50, at + length + 70]
    const inner = road / 2 + 14
    const steps = Math.round((to - from) / 14)
    const rim = Array.from({ length: steps + 1 }, (_, step) => {
      const depth = 46 * Math.sin((Math.PI * step) / steps) ** 0.45
      const { x, y } = toTheRight(
        courseAt(course, from + ((to - from) * step) / steps),
        inner + depth,
      )
      return `L${round(x)},${round(y)}`
    })
    return {
      shape: `${pathAlong(course, from, to, inner).d}${rim.reverse().join('')}Z`,
      furrows: [6, 13, 20, 27, 34, 41]
        .map((aside) => pathAlong(course, from, to, inner + aside).d)
        .join(''),
    }
  })
}

/** Pedrinhas espalhadas num ladrilho, sempre iguais: a sequência não se repete nem se amontoa. */
const pebbles = (count: number, first: number, size: number) =>
  Array.from({ length: count }, (_, index) => {
    const at = (step: number) => round((((index + first) * step) % 1) * size)
    return `M${at(0.7548777)},${at(0.5698403)}h0`
  }).join('')

/** Linha de chegada quadriculada: só os quadrados brancos. */
function chequers(road: number): string {
  const size = road / 8
  return Array.from({ length: 24 }, (_, index) => [index % 3, Math.floor(index / 3)])
    .filter(([column, row]) => (column + row) % 2 === 0)
    .map(([column, row]) => `M${column * size},${row * size - road / 2}h${size}v${size}h${-size}z`)
    .join('')
}

/** Vagas do grid, em zigue-zague até onde a reta alcança. O carro para na primeira. */
function gridBoxes(road: number, car: number, room: number): string {
  const step = car * 0.66
  return Array.from({ length: Math.floor((room - car * 0.3) / step) }, (_, slot) => {
    const [front, y] = [round(-8 - slot * step), (slot % 2 ? -1 : 1) * road * 0.25]
    const [length, half] = [round(car * 0.22), round(car * 0.24)]
    return `M${round(front - length)},${round(y - half)}h${length}v${2 * half}h${-length}`
  }).join('')
}

/** As duas luzes laranja, uma maior e outra menor, são um pai e um filho vendo a corrida. */
function Grandstand({ course, road }: { course: Course; road: number }) {
  const { from, to, rows } = grandstand(course, road)
  const middle = pathAlong(course, from, to, rows[2].offset).d
  const depth = rows.length * SEAT
  const [father, son] = rows[1].seats.slice(5).map(({ x, y }) => ({ cx: round(x), cy: round(y) }))
  return (
    <g className="track__stand">
      <path className="track__stand-rim" d={middle} strokeWidth={depth + 11} />
      <path className="track__stand-floor" d={middle} strokeWidth={depth + 8} />
      {rows.map(({ offset }, index) => {
        const { d } = pathAlong(course, from, to, offset)
        return (
          <g key={offset}>
            <path className="track__crowd" d={d} strokeDasharray={`0 ${SEAT}`} />
            <path
              className="track__crowd track__crowd--lit"
              d={d}
              strokeDasharray={[0, 3, 0, 5, 0, 2, 0, 7].map((gap) => gap * SEAT).join(' ')}
              strokeDashoffset={-index * 4 * SEAT}
            />
          </g>
        )
      })}
      <circle className="track__fans" {...father} r="3.9" />
      <circle className="track__fans" {...son} r="2.9" />
    </g>
  )
}

/** O que fica parado. Uma volta nova não muda o desenho, então o React só o monta uma vez. */
const Road = memo(function Road({ name }: { name: CircuitName }) {
  const { width, height, road, car } = circuits[name]
  const { course, line } = planOf(name)
  const axis = `${pathAlong(course, 0, course.length).d}Z`
  const infield = `${pathAlong(course, 0, course.length, -road / 2 - EDGE).d}Z`
  const outside = `M-600,-90H${width + 600}V${height + 500}H-600Z`
  const lights = Array.from({ length: Math.round(course.length / 420) }, (_, index) =>
    courseAt(course, 160 + index * 420),
  )
  const rubber = `M${line.x.map((x, i) => `${round(x)},${round(line.y[i])}`).join('L')}Z`
  const lastStraight = course.legs[course.legs.length - 1]

  return (
    <svg
      className="track__road"
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <path id={`track-line-${name}`} d={rubber} />
        <clipPath id={`track-floodlit-${name}`}>
          <path d={`${outside}${infield}`} clipRule="evenodd" />
        </clipPath>
        <radialGradient id={`track-flood-${name}`}>
          <stop className="track__flood" offset="0" stopOpacity="0.11" />
          <stop className="track__flood" offset="0.5" stopOpacity="0.05" />
          <stop className="track__flood" offset="1" stopOpacity="0" />
        </radialGradient>
        <pattern
          id={`track-ground-${name}`}
          width="56"
          height="56"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-52)"
        >
          <rect className="track__mown" width="28" height="56" />
        </pattern>
        <pattern
          id={`track-gravel-${name}`}
          width="46"
          height="46"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(17)"
        >
          <rect className="track__gravel" width="46" height="46" />
          <path className="track__pebbles" d={pebbles(52, 1, 46)} />
          <path className="track__pebbles track__pebbles--lit" d={pebbles(20, 60, 46)} />
        </pattern>
        <linearGradient
          id={`track-dusk-${name}`}
          gradientUnits="userSpaceOnUse"
          y1="-90"
          y2="30"
          x2="0"
        >
          <stop offset="0" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <mask
          id={`track-field-${name}`}
          maskUnits="userSpaceOnUse"
          x="-600"
          y="-90"
          width={width + 1200}
          height={height + 590}
        >
          <rect
            x="-600"
            y="-90"
            width={width + 1200}
            height={height + 590}
            fill={`url(#track-dusk-${name})`}
          />
        </mask>
      </defs>

      {/* Do lado de fora, grama cortada em faixas; o miolo fica liso para o texto. */}
      <path
        d={`${outside}${axis}`}
        fill={`url(#track-ground-${name})`}
        fillRule="evenodd"
        mask={`url(#track-field-${name})`}
      />
      <Grandstand course={course} road={road} />
      {layGravel(course, road).map(({ shape, furrows }, index) => (
        <g key={index}>
          <clipPath id={`track-trap-${name}-${index}`}>
            <path d={shape} />
          </clipPath>
          <path d={shape} fill={`url(#track-gravel-${name})`} />
          <path
            className="track__furrows"
            d={furrows}
            clipPath={`url(#track-trap-${name}-${index})`}
          />
        </g>
      ))}

      <path className="track__shoulder" d={axis} strokeWidth={road + 14} />
      {layKerbs(course, road).map(({ d, length }) => {
        // Número ímpar de blocos: a zebra começa e termina em laranja.
        const blocks = 2 * Math.round(length / 26) + 1
        return (
          <g key={d} strokeWidth={KERB}>
            <path className="track__kerb" d={d} />
            <path className="track__kerb track__kerb--orange" d={d} pathLength={blocks} />
          </g>
        )
      })}
      <path className="track__edge" d={axis} strokeWidth={road + 2 * EDGE} />
      <path className="track__asphalt" d={axis} strokeWidth={road} />
      {[0.58, 0.48, 0.38, 0.28, 0.18].map((share) => (
        <use
          key={share}
          className="track__rubber"
          href={`#track-line-${name}`}
          strokeWidth={round(car * share)}
        />
      ))}

      {/* Refletores da pista: o miolo fica no escuro, para o texto. */}
      <g clipPath={`url(#track-floodlit-${name})`} fill={`url(#track-flood-${name})`}>
        {lights.map(({ x, y }) => (
          <circle key={`${x},${y}`} cx={round(x)} cy={round(y)} r="190" />
        ))}
      </g>

      <g transform={place(courseAt(course, 0))}>
        <path
          className="track__finish"
          d={`M0,${-road / 2}h${(road / 8) * 3}v${road}h${(-road / 8) * 3}z`}
        />
        <path className="track__chequers" d={chequers(road)} />
        <path className="track__grid" d={gridBoxes(road, car, lastStraight.length)} />
      </g>
    </svg>
  )
})

/** Protótipo de endurance visto de cima, com o bico para a direita, em 200 × 82. */
function Car() {
  return (
    <>
      <path
        className="track__floor"
        d="M98,0C98,14 95,27 89,34C85,38.5 79,41 71,41H-86C-94,41 -99,38 -100,34V-34C-99,-38 -94,-41 -86,-41H71C79,-41 85,-38.5 89,-34C95,-27 98,-14 98,0Z"
      />
      <path
        className="track__body"
        d="M96,0C96,12 94,23 89.5,30C86,36 80,39.5 71,39.5H53C44,39.5 38,37 32,33C25,28.5 13,28 2,29C-12,30.5 -22,33.5 -30,37C-36,39.3 -42,39.8 -48,39.8H-78C-86,39.8 -91,37 -93,32L-95,20V-20L-93,-32C-91,-37 -86,-39.8 -78,-39.8H-48C-42,-39.8 -36,-39.3 -30,-37C-22,-33.5 -12,-30.5 2,-29C13,-28 25,-28.5 32,-33C38,-37 44,-39.5 53,-39.5H71C80,-39.5 86,-36 89.5,-30C94,-23 96,-12 96,0Z"
      />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(1 ${side})`}>
          {/* Crista dos para-lamas, vinco da tampa do motor, vão do bico e respiros das rodas */}
          <path
            className="track__crest"
            d="M84,33C74,36 58,36 46,34.5M-34,34.5C-46,36.5 -64,36.5 -84,35"
          />
          <path
            className="track__shade"
            d="M-24,23C-40,19 -60,15 -94,14V23C-76,24.5 -56,27 -44,30.5C-37,31 -28,28 -24,23Z"
          />
          <path
            className="track__floor"
            d="M91,12.5L88.5,22.5C78,25.5 60,26.5 46,26C36,25.6 26,24.5 14,25.5L20,21C32,19 40,13.5 49,12C62,10.6 78,11 91,12.5Z"
          />
          <path
            className="track__vents"
            d="M52,29.5v5M59,29.5v5M66,29.5v5M-60,30v5M-67,30v5M-74,30v5"
          />
        </g>
      ))}
      {/* Cabine em gota, que se afina na barbatana */}
      <path
        className="track__floor"
        d="M42,0C42,9 36,15.5 26,18C12,21 -6,20 -20,14.5C-38,8 -56,2.6 -94,1.8V-1.8C-56,-2.6 -38,-8 -20,-14.5C-6,-20 12,-21 26,-18C36,-15.5 42,-9 42,0Z"
      />
      <path
        className="track__glass"
        d="M39,0C39,8 33.5,13.6 25,15.6L16,13C19.5,9 21,4.5 21,0C21,-4.5 19.5,-9 16,-13L25,-15.6C33.5,-13.6 39,-8 39,0Z"
      />
      <path className="track__fin" d="M-34,0H-92" />
      {/* Asa traseira */}
      <path className="track__floor" d="M-103,-38h13v76h-13z" />
      <path className="track__fin" d="M-90.8,-38v76" />
      {[1, -1].map((side) => (
        <g key={side} transform={`scale(1 ${side})`}>
          <path className="track__body" d="M-106,37.9h23v3.6h-23z" />
          <path className="track__headlight" d="M93,22L86.5,32.5L77,36L85,25.5Z" />
          <path className="track__taillight" d="M-104,20v15" />
        </g>
      ))}
      <path className="track__lightbar" d="M93.5,-22C95.2,-14 95.2,14 93.5,22" />
    </>
  )
}

/** O que muda: marcas, rastro e o carro, com os faróis acesos. O motorista (trackDriver) os conduz. */
const Traffic = memo(function Traffic({ name }: { name: CircuitName }) {
  const { car } = circuits[name]
  const { poseAt, start } = planOf(name)

  return (
    <>
      <defs>
        {/* O foco do gradiente fica no farol: a luz sai concentrada e se abre no asfalto. */}
        <radialGradient id={`track-beam-${name}`} fx="0.02">
          <stop offset="0" className="track__beam-core" />
          <stop offset="0.08" className="track__beam-near" />
          <stop offset="0.3" className="track__beam-middle" />
          <stop offset="0.6" className="track__beam-far" />
          <stop offset="1" className="track__beam-end" />
        </radialGradient>
        {['smoke', 'dust'].map((kind) => (
          <radialGradient
            key={kind}
            id={`track-${kind}-${name}`}
            className={`track__${kind}-cloud`}
          >
            <stop offset="0" stopOpacity="0.62" />
            <stop offset="0.45" stopOpacity="0.32" />
            <stop offset="1" stopOpacity="0" />
          </radialGradient>
        ))}
        <radialGradient id={`track-brake-${name}`}>
          <stop offset="0" className="track__brake-core" />
          <stop offset="1" className="track__beam-end" />
        </radialGradient>
      </defs>

      <g className="track__marks" />
      <g className="track__trail">
        {Array.from({ length: TRAIL.layers }, (_, layer) => (
          <g key={layer} strokeOpacity={((layer + 4) / (TRAIL.layers + 3)).toFixed(2)}>
            <path className="track__trail-halo" strokeWidth={5 + layer} />
            <path className="track__trail-streak" />
          </g>
        ))}
      </g>

      <g className="track__car" transform={place(poseAt(start))}>
        <g transform={`scale(${car / 200})`}>
          <ellipse
            className="track__brake"
            cx="-112"
            rx="52"
            ry="50"
            fill={`url(#track-brake-${name})`}
          />
          <g className="track__beams">
            {[1, -1].map((side) => (
              <ellipse
                key={side}
                cx="428"
                rx="352"
                ry="92"
                fill={`url(#track-beam-${name})`}
                transform={`translate(0 ${30 * side}) rotate(${3 * side} 88 0)`}
              />
            ))}
          </g>
          <Car />
        </g>
      </g>
      {/* Cada nuvem escolhe o seu tom por estas variáveis (TrackScene.css). */}
      <g
        className="track__smoke"
        style={
          {
            '--track-smoke-fill': `url(#track-smoke-${name})`,
            '--track-dust-fill': `url(#track-dust-${name})`,
          } as CSSProperties
        }
      />
    </>
  )
})

export function Circuit({ name }: { name: CircuitName }) {
  const { width, height } = circuits[name]
  return (
    <div className={`track__circuit track__circuit--${name}`}>
      <Road name={name} />
      {/* Num SVG à parte, para a pista não ser repintada a cada quadro. */}
      <svg
        className="track__traffic"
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
