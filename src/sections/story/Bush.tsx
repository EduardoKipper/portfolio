import type { ReactNode } from 'react'
import {
  BUSH,
  backLeaves,
  frontLeaves,
  ground,
  hollow,
  leaves,
  mass,
  twigs,
  type Leaf,
} from './bushShapes'
import type { Mark } from './pencil'
import './pencil.css'

export const Marks = ({ of }: { of: Mark[] }) =>
  of.map(({ name, d }, index) => <path key={index} className={name} d={d} />)

export const Leaves = ({ of }: { of: Leaf[] }) =>
  of.map(({ shape, transform }, index) => (
    <use key={index} href={`#bush-leaf-${shape}`} transform={transform} />
  ))

interface BushProps {
  className: string
  /** Largura do quadro, para quem sai pela direita. */
  width?: number
  /** Quem aparece por trás da moita. */
  behind?: ReactNode
  /** Quem espia de dentro dela. */
  children?: ReactNode
}

/** A moita do arqueiro: no convite da página inicial, com ele dentro; na 404, revirada. Uma por página. */
export function Bush({ className, width = BUSH.w, behind, children }: BushProps) {
  return (
    <svg
      className={`${className} pencil`}
      viewBox={`0 0 ${width} ${BUSH.h}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {leaves.map((marks, index) => (
          <g key={index} id={`bush-leaf-${index}`}>
            <Marks of={marks} />
          </g>
        ))}
      </defs>
      <Marks of={ground} />
      {behind}
      <Marks of={twigs} />
      <Marks of={mass} />
      <Leaves of={backLeaves} />
      <Marks of={hollow} />
      {children}
      <Leaves of={frontLeaves} />
    </svg>
  )
}
