import { Fragment, memo } from 'react'
import { facing, placeAt, plate, toPath, type Face, type Place } from './cityGeometry'
import { LENGTH, shells, type Model } from './cityPlan'
import { CarShadow } from './cityShade'
import { RING, STEPS, Skin, inset, ring } from './citySurface'

/*
 * Carros de cantos curvos. A carroceria é uma pilha de anéis arredondados; cada pedacinho dela
 * recebe o tom da luz naquele ponto, sem contorno, e os de mesmo tom vão num traçado só.
 */

/** Pedaços do anel: cantos e os trechos dos faróis e das lanternas. */
const isCorner = (slice: number) => slice % (STEPS + 1) !== STEPS
const isHeadlight = (slice: number) =>
  (slice >= STEPS + 3 && slice < 2 * STEPS + 1) || (slice >= 2 * STEPS + 2 && slice < 2 * STEPS + 4)
const isTaillight = (slice: number) =>
  (slice >= 0 && slice < 2) || (slice >= 3 * STEPS + 5 && slice < 4 * STEPS + 3)

/* ---- Modelos ---- */

const smooth = (from: number, to: number, at: number) => {
  const t = Math.min(1, Math.max(0, (at - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

const disc = (place: Place, l: number, w: number, z: number, radius: number): Face =>
  Array.from({ length: 14 }, (_, index) => {
    const angle = (index * Math.PI) / 7
    return place(l - Math.sign(w) * radius * Math.cos(angle), w, z + radius * Math.sin(angle))
  })

type Layer = { name: string; d: string }[]

/** Arco, pneu e calota de cada roda. */
function wheels(place: Place, side: number, axles: number[], radius: number): Layer {
  const discs = (z: number, size: number) =>
    toPath(facing(axles.flatMap((l) => [-side, side].map((w) => disc(place, l, w, z, size)))))
  return [
    { name: 'city__arch', d: discs(radius + 0.008, radius * 1.16) },
    { name: 'city__tire', d: discs(radius, radius) },
    { name: 'city__hub', d: discs(radius, radius * 0.5) },
  ]
}

function carLayers(model: Exclude<Model, 'truck'>, heading: number): Layer {
  const place = placeAt(0, 0, heading)
  const half = LENGTH[model] / 2
  const { width, belt, cabin } = shells[model]
  const side = width / 2
  const plan = { back: -half, front: half, side, tail: 0.085, nose: 0.13 }

  // O capô desce até o para-choque; a tampa de trás cai só um pouco.
  const top = (l: number) =>
    belt - 0.055 * smooth(cabin.low[1] - 0.04, half, l) - 0.02 * smooth(-half + 0.14, -half, l)
  const at = (part: number) => (l: number) => 0.05 + (top(l) - 0.05) * part

  const body = new Skin()
  body.loft(
    [
      ring(place, inset(plan, 0.02), 0.045),
      ring(place, plan, at(0.24)),
      ring(place, plan, at(0.5)),
      ring(place, inset(plan, 0.006), at(0.78)),
      ring(place, inset(plan, 0.026), at(0.95)),
      ring(place, inset(plan, 0.06), top),
    ],
    (band, slice) => {
      if (band === 0) return 'city__sill'
      if (band === 2 && isHeadlight(slice)) return 'city__lamp'
      if (band === 2 && isTaillight(slice)) return 'city__brake'
      return 'paint'
    },
  )
  body.add('paint', ring(place, inset(plan, 0.058), top))
  // Capô e tampa em fatias, para a luz acompanhar a inclinação.
  const deck = side - 0.058
  const cuts = Array.from(
    { length: 9 },
    (_, index) => -half + 0.06 + (index / 8) * (2 * half - 0.12),
  )
  cuts.slice(1).forEach((to, index) => {
    const from = cuts[index]
    const wide = (l: number) => deck - (l > half - 0.09 || l < -half + 0.09 ? 0.03 : 0)
    body.add('paint', [
      place(from, -wide(from), top(from)),
      place(to, -wide(to), top(to)),
      place(to, wide(to), top(to)),
      place(from, wide(from), top(from)),
    ])
  })

  const house = new Skin()
  if (model === 'pickup') {
    const bed = {
      back: -half + 0.05,
      front: cabin.low[0] - 0.02,
      side: side - 0.05,
      tail: 0.02,
      nose: 0.02,
    }
    house.add('city__bed', ring(place, bed, belt + 0.002))
  }
  // Uma faixa de vidro só, em volta de tudo, e o teto pousado nela.
  const low = {
    back: cabin.low[0],
    front: cabin.low[1],
    side: side - 0.022,
    tail: 0.05,
    nose: 0.09,
  }
  const high = {
    back: cabin.high[0],
    front: cabin.high[1],
    side: side - 0.056,
    tail: 0.055,
    nose: 0.065,
  }
  const roof = inset(high, -0.008)
  house.loft(
    [ring(place, low, (l) => top(l) - 0.004), ring(place, high, cabin.z - 0.035)],
    () => 'glass',
  )
  const shell = new Skin()
  shell.loft(
    [
      ring(place, roof, cabin.z - 0.038),
      ring(place, roof, cabin.z - 0.018),
      ring(place, inset(roof, 0.018), cabin.z - 0.004),
      ring(place, inset(roof, 0.045), cabin.z),
    ],
    () => 'paint',
  )
  shell.add('paint', ring(place, inset(roof, 0.045), cabin.z))
  // Colunas finas, só nas laterais
  const pillars = model === 'pickup' ? [] : [(high.back + high.front) / 2]
  const posts = pillars.flatMap((l) =>
    [-1, 1].map((hand) => {
      const strip = [
        place(l - 0.01, hand * (low.side + 0.001), belt - 0.004),
        place(l + 0.01, hand * (low.side + 0.001), belt - 0.004),
        place(l + 0.01, hand * (high.side + 0.001), cabin.z - 0.034),
        place(l - 0.01, hand * (high.side + 0.001), cabin.z - 0.034),
      ]
      return hand < 0 ? strip : strip.reverse()
    }),
  )

  return [
    ...body.paths(),
    ...wheels(place, side + 0.001, [-half * 0.6, half * 0.62], 0.066),
    {
      name: 'city__plate',
      d: toPath(facing([plate(place, -half - 0.001, [-0.045, 0.045], [0.1, 0.135])])),
    },
    ...house.paths(),
    { name: 'city__post', d: toPath(facing(posts)) },
    ...shell.paths(),
  ]
}

/** Caminhão: baú de cantos levemente curvos e cabine arredondada, com vão entre os dois. */
function truckLayers(heading: number): Layer {
  const place = placeAt(0, 0, heading)
  const half = LENGTH.truck / 2
  const side = 0.21
  const chassis = new Skin()
  const base = { back: -half + 0.02, front: half - 0.04, side: side - 0.03, tail: 0.02, nose: 0.02 }
  chassis.loft([ring(place, base, 0.06), ring(place, base, 0.14)], () => 'city__sill')
  chassis.add('city__sill', ring(place, base, 0.14))

  const cab = new Skin()
  const nose = { back: half - 0.4, front: half, side, tail: 0.03, nose: 0.09 }
  const brow = { ...nose, front: half - 0.07, side: side - 0.02, nose: 0.08 }
  cab.loft(
    [
      ring(place, inset(nose, 0.01), 0.07),
      ring(place, nose, 0.12),
      ring(place, nose, 0.17),
      ring(place, nose, 0.25),
      ring(place, brow, 0.39),
      ring(place, inset(brow, 0.012), 0.43),
      ring(place, inset(brow, 0.04), 0.45),
    ],
    (band, slice) => {
      if (band === 0) return 'city__sill'
      if (band === 1 && isHeadlight(slice)) return 'city__lamp'
      return band === 3 && !isCorner(slice) && slice !== RING - 1 ? 'glass' : 'paint'
    },
  )
  cab.add('paint', ring(place, inset(brow, 0.04), 0.45))

  const cargo = new Skin()
  const box = { back: -half, front: half - 0.46, side: side + 0.02, tail: 0.025, nose: 0.025 }
  cargo.loft(
    [
      ring(place, box, 0.13),
      ring(place, box, 0.17),
      ring(place, box, 0.6),
      ring(place, inset(box, 0.015), 0.62),
    ],
    (band) => (band === 0 ? 'city__sill' : 'paint'),
  )
  cargo.add('paint', ring(place, inset(box, 0.015), 0.62))
  const door = (w: number, wide: number) => plate(place, -half - 0.001, [w, w + wide], [0.18, 0.58])
  const lights = [-side, side - 0.07].map((w) =>
    plate(place, -half - 0.002, [w, w + 0.07], [0.135, 0.165]),
  )

  // O que está mais longe de quem olha vem antes: de costas, a cabine; de frente, o baú.
  const [ahead, across] = place(1, 0, 0)
  const parts = [cab.paths(), cargo.paths()]
  return [
    ...chassis.paths(),
    ...(ahead + across > 0 ? parts.reverse() : parts).flat(),
    { name: 'city__seam', d: toPath(facing([door(-0.006, 0.012)])) },
    { name: 'city__brake', d: toPath(facing(lights)) },
    ...wheels(place, side + 0.021, [-0.5, 0.56], 0.078),
  ]
}

/** Cada direção é calculada uma vez só, mesmo com a fila inteira passando por ela. */
const drawn = new Map<string, Layer>()

function layersOf(model: Model, heading: number): Layer {
  const key = `${model} ${heading}`
  const known = drawn.get(key)
  if (known) return known
  const layers = (model === 'truck' ? truckLayers(heading) : carLayers(model, heading)).filter(
    ({ d }) => d,
  )
  drawn.set(key, layers)
  return layers
}

interface CarShapeProps {
  model: Model
  /** Para onde aponta, em graus inteiros. */
  heading: number
  /** Cor da lataria: uma das classes city__paint em CityScene.css. */
  paint: string
  braking?: boolean
}

/** Um modelo virado para `heading`: de costas, freios e placa; de frente, faróis. */
export const CarShape = memo(function CarShape({
  model,
  heading,
  paint,
  braking = true,
}: CarShapeProps) {
  const side = model === 'truck' ? 0.21 : shells[model].width / 2
  return (
    <Fragment>
      <CarShadow place={placeAt(0, 0, heading)} half={LENGTH[model] / 2} side={side} />
      <g className={`city__body city__paint--${paint}`}>
        {layersOf(model, heading).map(({ name, d }, index) => (
          <path
            key={index}
            className={name === 'city__brake' && !braking ? `${name} city__brake--off` : name}
            d={d}
          />
        ))}
      </g>
    </Fragment>
  )
})
