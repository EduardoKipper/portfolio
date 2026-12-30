import type { Dot, Mark } from '../sections/story/pencil'

/** Classes que o visitante escolhe, na ordem em que aparecem. */
export const CLASSES = ['warrior', 'archer', 'sorcerer', 'bard'] as const
export type ClassId = (typeof CLASSES)[number]

export type DragonPose =
  'asleep' | 'idle' | 'inhale' | 'fire' | 'claw' | 'hit' | 'drowsy' | 'beaten'

export type HeroPose = 'idle' | 'ready' | 'attack' | 'block' | 'hurt' | 'down' | 'cheer'

/** Peça de uma figura: gira em torno do eixo dela e leva junto as que estão presas. */
export interface Part {
  name: string
  marks: Mark[]
  /** Eixo do giro, em coordenadas da figura. */
  pivot: Dot
  /** Presas a esta peça, desenhadas atrás dela. */
  behind?: Part[]
  /** Presas a esta peça, desenhadas na frente dela. */
  parts?: Part[]
  /** Só aparece nas poses que pedem, como a pálpebra fechada. */
  hidden?: boolean
}

export interface Turn {
  /** Graus, no sentido do relógio. */
  turn?: number
  move?: Dot
  scale?: Dot
  show?: boolean
}

/** Desenho articulado: as peças, de trás para a frente, e o que cada uma faz em cada pose. */
export interface Figure<Pose extends string> {
  parts: Part[]
  poses: Record<Pose, Record<string, Turn>>
}

/** O dragão olha para a esquerda, numa caixa de 640 × 520, com o chão em y = 500. */
export interface DragonFigure extends Figure<DragonPose> {
  /** Boca aberta na pose `fire`. */
  mouth: Dot
  /** Escama que falta no peito, vista nas poses `idle` e `inhale`. */
  chest: Dot
}

/** O herói olha para a direita, com a origem no chão, sob o quadril, e uns 150 de altura. */
export interface HeroFigure extends Figure<HeroPose> {
  /** De onde sai o golpe na pose `attack`. */
  hand: Dot
}

/** O que cruza a cena: dois golpes do dragão e um de cada classe. */
export type Effect = 'fire' | 'claw' | 'slash' | 'arrow' | 'bolt' | 'song'

/** Pontos em que as coisas acontecem, em coordenadas da cena. */
export interface StagePoints {
  chest: Dot
  mouth: Dot
  /** Centro do corpo do herói. */
  hero: Dot
  hand: Dot
}

export interface Stage {
  /** Grupo vazio por cima do desenho, para um desafio desenhar nele com createPortal. */
  layer: SVGGElement
  points: StagePoints
}

export interface Cue {
  dragon?: DragonPose
  hero?: HeroPose
}

export interface ChallengeResult {
  success: boolean
  /** Quantas barras o golpe tira; o tiro furtivo tira duas. */
  power?: 1 | 2
  reason?: 'early' | 'late' | 'miss'
}

/** Um desafio dura uma rodada: monta, avisa o que o dragão faz, espera a pessoa e termina. */
export interface ChallengeProps {
  /** De 0 a 3, cada rodada um pouco mais difícil. */
  level: number
  /** Texto do botão ou o nome de cada tecla, do idioma da página. */
  labels: string[]
  /** Frase curta de como se joga. */
  hint: string
  /** Nulo até a cena montar. */
  stage: Stage | null
  /** A pessoa prefere menos movimento: sem deslocamento, e com mais tempo para agir. */
  calm: boolean
  onCue: (cue: Cue) => void
  /** Chamado uma vez só. */
  onDone: (result: ChallengeResult) => void
}
