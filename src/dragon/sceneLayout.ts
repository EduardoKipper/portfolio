import type { Dot } from '../sections/story/pencil'
import type { DragonFigure, HeroFigure, StagePoints } from './types'

/* Onde cada um fica: deitada, dragão e herói frente a frente; em pé, o herói embaixo do dragão. */

interface Spot {
  x: number
  y: number
  scale: number
}

export interface SceneLayout {
  width: number
  height: number
  /** Altura do chão. */
  ground: number
  /** Canto da caixa do dragão. */
  dragon: Spot
  /** Pés do herói. */
  hero: Spot
  /** Primeiro "Z" do sono, na caixa do dragão. */
  snore: Dot
  /** Quanto cada um se afasta quando o dragão deita: a cabeça dele vai longe no chão. */
  lying: { dragon: number; hero: number }
}

const snore: Dot = [62, 284]

export const LAYOUTS = {
  wide: {
    width: 1140,
    height: 656,
    ground: 620,
    dragon: { x: 432, y: 94, scale: 1.05 },
    hero: { x: 210, y: 620, scale: 1.35 },
    snore,
    lying: { dragon: 0, hero: 0 },
  },
  tall: {
    width: 780,
    height: 576,
    ground: 540,
    dragon: { x: 156, y: 92, scale: 0.9 },
    hero: { x: 108, y: 542, scale: 1.12 },
    snore,
    lying: { dragon: 40, hero: -40 },
  },
} satisfies Record<string, SceneLayout>

const place = ({ x, y, scale }: Spot, [dx, dy]: Dot): Dot => [x + dx * scale, y + dy * scale]

export const transformOf = ({ x, y, scale }: Spot) => `translate(${x} ${y}) scale(${scale})`

export const stagePoints = (
  layout: SceneLayout,
  dragon: DragonFigure,
  hero: HeroFigure,
): StagePoints => ({
  chest: place(layout.dragon, dragon.chest),
  mouth: place(layout.dragon, dragon.mouth),
  hero: place(layout.hero, [0, -75]),
  hand: place(layout.hero, hero.hand),
})
