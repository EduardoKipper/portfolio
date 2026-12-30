import { isoPoints, type Point3 } from '../isometric'

/*
 * Sólidos da cidade além do bloco reto de IsoBox: telhados, árvores e carros virados para qualquer
 * lado. As faces são listas de pontos do mundo, sempre na ordem que deixa a normal para fora.
 */

/** Janela do desenho, em pixels do SVG. */
export const VIEW = { x: -470, y: -392, w: 960, h: 922 } as const

export type Face = Point3[]

export const screen = (point: Point3) => isoPoints(point).split(',').map(Number) as [number, number]

export const translate = (point: Point3) => `translate(${screen(point).join(' ')})`

type Pixel = readonly [x: number, y: number]

/** Número curto, com uma casa: 0.5 vira .5 e -0 vira 0. */
const short = (value: number) => String(Math.round(value * 10) / 10 || 0).replace(/^(-?)0\./, '$1.')

/**
 * Contornos fechados num só traçado. Cada ponto é escrito a partir do anterior: formas iguais em
 * lugares diferentes viram o mesmo texto, que a compressão quase não cobra.
 */
export const outlinesPath = (outlines: Pixel[][]) =>
  outlines
    .map(([start, ...rest]) => {
      let last = start
      const steps = rest.map(([x, y]) => {
        const step = `${short(x - last[0])},${short(y - last[1])}`
        last = [x, y]
        return step
      })
      return `M${short(start[0])},${short(start[1])}l${steps.join(' ')}z`
    })
    .join('')

/** Várias faces num só <path>. */
export const toPath = (faces: Face[]) => outlinesPath(faces.map((face) => face.map(screen)))

/** Coordenadas de uma peça virada para uma direção: comprimento à frente, largura à direita. */
export type Place = (l: number, w: number, z: number) => Point3

export function placeAt(x: number, y: number, heading: number): Place {
  const angle = (heading * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  return (l, w, z) => [x + l * cos - w * sin, y + l * sin + w * cos, z]
}

export type Slab = readonly [back: number, front: number, left: number, right: number, z: number]

/** Entre dois retângulos horizontais: lado esquerdo, dianteira, lado direito, traseira e topo. */
export function solid(place: Place, low: Slab, high: Slab): Face[] {
  const ring = ([back, front, left, right, z]: Slab) => [
    place(back, left, z),
    place(front, left, z),
    place(front, right, z),
    place(back, right, z),
  ]
  const [bottom, top] = [ring(low), ring(high)]
  const sides = bottom.map((corner, index) => {
    const next = (index + 1) % 4
    return [corner, bottom[next], top[next], top[index]]
  })
  return [...sides, top]
}

type Range = readonly [from: number, to: number]

/** Retângulo em pé na traseira (l negativo) ou na dianteira. */
export function plate(place: Place, l: number, [w0, w1]: Range, [z0, z1]: Range): Face {
  const [near, far] = l > 0 ? [w0, w1] : [w1, w0]
  return [place(l, near, z0), place(l, far, z0), place(l, far, z1), place(l, near, z1)]
}

export function normalOf(face: Face): Point3 {
  let [nx, ny, nz] = [0, 0, 0]
  face.forEach(([ax, ay, az], index) => {
    const [bx, by, bz] = face[(index + 1) % face.length]
    nx += (ay - by) * (az + bz)
    ny += (az - bz) * (ax + bx)
    nz += (ax - bx) * (ay + by)
  })
  return [nx, ny, nz]
}

const TINY = 1e-6

/** Quem olha está em (1, 1, 1). */
export const isFacing = (normal: Point3) => normal[0] + normal[1] + normal[2] > TINY

/** Só as faces viradas para quem olha. */
export const facing = (faces: Face[]) => faces.filter((face) => isFacing(normalOf(face)))

/** Lado que define o tom da face, com os nomes de IsoBox. */
export function sideOf([nx, ny]: Point3): 'left' | 'right' | 'top' {
  if (Math.max(nx, ny) < TINY) return 'top'
  return nx > ny ? 'right' : 'left'
}

/** Gerador determinístico (mulberry32): o desenho pré-renderizado e o do navegador são iguais. */
export function randomFrom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}
