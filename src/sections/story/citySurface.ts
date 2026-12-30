import type { Point3 } from '../isometric'
import { isFacing, normalOf, outlinesPath, screen, type Face, type Place } from './cityGeometry'

/*
 * Superfícies de cantos curvos: pilhas de anéis arredondados. Cada pedacinho recebe o tom da luz
 * naquele ponto, sem contorno, e os de mesmo tom vão num traçado só.
 */

/** Pontos por canto do anel: o bastante para a curva parecer lisa neste tamanho. */
export const STEPS = 4
export const RING = 4 * (STEPS + 1)

export interface Outline {
  back: number
  front: number
  /** Metade da largura. */
  side: number
  /** Raio dos cantos de trás e da frente. */
  tail: number
  nose: number
}

type Height = number | ((l: number) => number)

/** Anel arredondado, na ordem de `solid`: esquerda, frente, direita e traseira. */
export function ring(
  place: Place,
  { back, front, side, tail, nose }: Outline,
  z: Height,
): Point3[] {
  const corner = (l: number, w: number, radius: number, start: number) =>
    Array.from({ length: STEPS + 1 }, (_, step) => {
      const angle = start + (step / STEPS) * (Math.PI / 2)
      const at = l + radius * Math.cos(angle)
      return place(at, w + radius * Math.sin(angle), typeof z === 'number' ? z : z(at))
    })
  return [
    ...corner(back + tail, -side + tail, tail, -Math.PI),
    ...corner(front - nose, -side + nose, nose, -Math.PI / 2),
    ...corner(front - nose, side - nose, nose, 0),
    ...corner(back + tail, side - tail, tail, Math.PI / 2),
  ]
}

/** Encolhe o contorno por igual. */
export const inset = ({ back, front, side, tail, nose }: Outline, by: number): Outline => ({
  back: back + by,
  front: front - by,
  side: side - by,
  tail: Math.max(tail - by, 0.01),
  nose: Math.max(nose - by, 0.01),
})

const TONES = 8

/** Tom de uma face, do mais escuro ao mais claro; a luz é a mesma das árvores. */
function toneOf(face: Face): number {
  const [nx, ny, nz] = normalOf(face)
  const light = (0.62 * nx + 0.08 * ny + 0.78 * nz) / Math.hypot(nx, ny, nz)
  return Math.min(TONES - 1, Math.max(0, Math.floor(((light + 0.15) / 1.15) * TONES)))
}

/**
 * Contorno de faces vizinhas do mesmo tom: a borda entre duas delas é percorrida nos dois sentidos
 * e some. O desenho é o mesmo, com uma fração dos pontos.
 */
function merged(faces: Face[]) {
  const edges = new Map<string, string[]>()
  for (const face of faces) {
    const corners = face.map((point) => screen(point).join())
    corners.forEach((from, index) => {
      const to = corners[(index + 1) % corners.length]
      if (from === to) return
      const back = edges.get(to)
      const shared = back?.indexOf(from) ?? -1
      if (back && shared >= 0) back.splice(shared, 1)
      else edges.set(from, [...(edges.get(from) ?? []), to])
    })
  }
  const outlines: [number, number][][] = []
  for (const start of edges.keys()) {
    while (edges.get(start)?.length) {
      const outline: [number, number][] = []
      let at = start
      do {
        outline.push(at.split(',').map(Number) as [number, number])
        at = edges.get(at)!.pop()!
      } while (at !== start)
      outlines.push(outline)
    }
  }
  return outlines
}

/** Junta as faces visíveis por classe. */
export class Skin {
  private readonly groups = new Map<string, Face[]>()

  add(kind: string, face: Face) {
    if (!isFacing(normalOf(face))) return
    const name = kind === 'paint' || kind === 'glass' ? `city__${kind}-${toneOf(face)}` : kind
    this.groups.set(name, [...(this.groups.get(name) ?? []), face])
  }

  /** Superfície entre anéis; `kindOf` diz o material pela faixa e pelo pedaço do anel. */
  loft(rings: Point3[][], kindOf: (band: number, slice: number) => string) {
    rings.slice(1).forEach((upper, band) => {
      const lower = rings[band]
      upper.forEach((corner, slice) => {
        const next = (slice + 1) % RING
        this.add(kindOf(band, slice), [lower[slice], lower[next], upper[next], corner])
      })
    })
  }

  paths() {
    return [...this.groups].map(([name, faces]) => ({ name, d: outlinesPath(merged(faces)) }))
  }
}
