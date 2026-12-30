import { randomFrom } from './cityGeometry'

/*
 * Lápis E.K.: desenha linhas, planos e hachuras com o traço medido nos desenhos do Eduardo. Os
 * números vêm de docs/estilo-ek/regras.json, e um teste confere que os dois continuam iguais.
 */

export const RULES = {
  /** Variação da largura ao longo do traço: desvio dividido pela média. */
  widthVariation: 0.28,
  /** Largura da ponta em relação ao meio: a linha termina cheia. */
  tip: 1.1,
  /** Parte das pontas que não encosta em outra linha. */
  looseEnds: 0.29,
  /** Largura das linhas de ênfase, em vezes o contorno. */
  emphasis: 1.55,
  /** Distância entre os riscos da hachura, em vezes o contorno. */
  hatchGap: 1.7,
  /** Pressão do contorno e da ênfase, de 0 (papel) a 1 (preto). */
  linePressure: 0.6,
  strongPressure: 0.82,
} as const

export type Dot = readonly [x: number, y: number]

/** Tom de um plano: papel, grafite esfregado, hachura, hachura forte e preto cheio. */
export type Shade = 0 | 1 | 2 | 3 | 4

export interface Mark {
  /** Classe em pencil.css. */
  name: string
  d: string
}

interface PlaneOptions {
  /** Direção dos riscos, em radianos: uma só por plano. */
  angle?: number
  /** Largura do contorno, em vezes a do lápis; 0 tira o contorno. */
  edge?: number
  /** Lápis laranja, para o que importa na cena. */
  orange?: boolean
}

interface LineOptions {
  weight?: number
  strong?: boolean
  orange?: boolean
  faint?: boolean
  /** Falso quando as duas pontas precisam encostar. */
  loose?: boolean
}

const mix = (from: number, to: number, part: number) => from + (to - from) * part
const between = (a: Dot, b: Dot, part: number): Dot => [
  mix(a[0], b[0], part),
  mix(a[1], b[1], part),
]
const lengthOf = (a: Dot, b: Dot) => Math.hypot(b[0] - a[0], b[1] - a[1])

const short = (value: number) => String(Math.round(value * 10) / 10 || 0).replace(/^(-?)0\./, '$1.')
/** Coordenadas a partir do ponto anterior: menos texto na página. */
function relative(dots: Dot[]): string {
  let [lastX, lastY] = [0, 0]
  return dots
    .map(([x, y]) => {
      const step = `${short(x - lastX)} ${short(y - lastY)}`
      // Soma o que foi escrito, e não o exato: assim o arredondamento não se acumula.
      lastX += Math.round((x - lastX) * 10) / 10
      lastY += Math.round((y - lastY) * 10) / 10
      return step
    })
    .join('l')
    .replaceAll(' -', '-')
}
const closed = (dots: Dot[]) => `M${relative(dots)}z`

export class Pencil {
  readonly marks: Mark[] = []
  private readonly random: () => number
  private readonly width: number

  constructor(seed: number, width = 2.3) {
    this.random = randomFrom(seed)
    this.width = width
  }

  private put(name: string, d: string) {
    const last = this.marks[this.marks.length - 1]
    if (last?.name === name) last.d += d
    else this.marks.push({ name, d })
  }

  /** Traço da mão: a largura respira, a ponta termina cheia e às vezes não chega ao encontro. */
  private stroke(path: Dot[], weight: number, loose: boolean): string {
    const { random, width } = this
    const shake = (dot: Dot): Dot => [
      dot[0] + (random() - 0.5) * width * 0.7,
      dot[1] + (random() - 0.5) * width * 0.7,
    ]
    const dots = path.map(shake)
    const trim = (end: Dot, next: Dot) => {
      const isLoose = loose && random() < RULES.looseEnds
      const cut = isLoose ? Math.min(0.16, (5 + random() * 9) / lengthOf(end, next)) : 0
      return between(end, next, cut)
    }
    dots[0] = trim(dots[0], dots[1])
    dots[dots.length - 1] = trim(dots[dots.length - 1], dots[dots.length - 2])

    const spine: Dot[] = []
    dots.slice(1).forEach((next, index) => {
      const steps = Math.max(1, Math.round(lengthOf(dots[index], next) / 26))
      for (let step = 0; step < steps; step += 1) {
        const dot = between(dots[index], next, step / steps)
        spine.push(step === 0 ? dot : [dot[0], dot[1] + (random() - 0.5) * width * 0.35])
      }
    })
    spine.push(dots[dots.length - 1])

    const [left, right]: [Dot[], Dot[]] = [[], []]
    // Sorteio uniforme: o desvio é a amplitude dividida por raiz de 12.
    const swing = RULES.widthVariation * Math.sqrt(12)
    spine.forEach((dot, index) => {
      const [before, after] = [
        spine[Math.max(index - 1, 0)],
        spine[Math.min(index + 1, spine.length - 1)],
      ]
      const long = lengthOf(before, after) || 1
      const isTip = index === 0 || index === spine.length - 1
      const half = ((width * weight) / 2) * (1 + (random() - 0.5) * swing) * (isTip ? RULES.tip : 1)
      const [nx, ny] = [
        (-(after[1] - before[1]) / long) * half,
        ((after[0] - before[0]) / long) * half,
      ]
      left.push([dot[0] + nx, dot[1] + ny])
      right.push([dot[0] - nx, dot[1] - ny])
    })
    return closed([...left, ...right.reverse()])
  }

  line(path: Dot[], options: LineOptions = {}) {
    const { weight = 1, strong = false, orange = false, faint = false, loose = true } = options
    const name = orange ? 'orange' : strong ? 'strong' : faint ? 'faint' : 'line'
    const wide = strong || orange ? weight * RULES.emphasis : weight
    this.put(`pencil__${name}`, this.stroke(path, wide, loose))
  }

  /** Riscos paralelos e irregulares, que param um pouco antes ou depois da borda. */
  private hatch(corners: Dot[], angle: number, gap: number): string {
    const { random, width } = this
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
    const turned = corners.map(([x, y]): Dot => [x * cos + y * sin, -x * sin + y * cos])
    const back = (x: number, y: number): Dot => [x * cos - y * sin, x * sin + y * cos]
    const heights = turned.map(([, y]) => y)
    const bottom = Math.max(...heights)
    let d = ''
    let y = Math.min(...heights) + width * random()
    while (y < bottom) {
      const level = y
      const crossings = turned
        .flatMap((a, index) => {
          const b = turned[(index + 1) % turned.length]
          if (a[1] > level === b[1] > level) return []
          return [a[0] + ((level - a[1]) / (b[1] - a[1])) * (b[0] - a[0])]
        })
        .sort((a, b) => a - b)
      for (let index = 0; index + 1 < crossings.length; index += 2) {
        const from = crossings[index] + random() * width
        const to = crossings[index + 1] - random() * width * 1.6
        if (to - from > 2) {
          d += `M${relative([back(from, level), back(to, level + (random() - 0.5) * 1.4)])}`
        }
      }
      y += width * RULES.hatchGap * gap * (0.75 + 0.5 * random())
    }
    return d
  }

  /** Plano reto, a peça de que tudo é feito. */
  plane(corners: Dot[], shade: Shade, options: PlaneOptions = {}) {
    const { angle = -0.8, edge = 1, orange = false } = options
    const ink = orange && shade > 0 ? 'orange-' : ''
    this.put(`pencil__rub-${ink}${shade}`, closed(corners))
    if (shade > 1) {
      const gap = { 2: 1.25, 3: 0.9, 4: 1.1 }[shade as 2 | 3 | 4]
      this.put(`pencil__hatch-${ink}${shade}`, this.hatch(corners, angle, gap))
    }
    if (edge === 0 || shade === 4) return
    const edges = corners.map((corner, index) =>
      this.stroke([corner, corners[(index + 1) % corners.length]], edge, true),
    )
    this.put('pencil__line', edges.join(''))
  }
}

/** Desenha uma vez e guarda os traços. */
export function sketch(seed: number, draw: (pencil: Pencil) => void, width?: number): Mark[] {
  const pencil = new Pencil(seed, width)
  draw(pencil)
  return pencil.marks
}
