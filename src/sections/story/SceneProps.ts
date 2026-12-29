import type { ReactNode } from 'react'

/** Toda cena da história é um bloco inteiro da página: recebe o texto do movimento e o posiciona. */
export interface SceneProps {
  /** Legenda da cena; em branco, a cena não mostra nenhuma. */
  caption?: string
  /** Andamento, título e texto do movimento (MovementText, em Story.tsx). */
  children: ReactNode
}
