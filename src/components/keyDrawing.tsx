import type { ReactNode, SVGProps } from 'react'
import type { Mark } from '../sections/story/pencil'
import '../sections/story/pencil.css'
import './keyDrawing.css'
import { EDGE, edges, hatch, RIM, rims, TILE } from './keyShapes'

export function Marks({ marks }: { marks: Mark[] }) {
  return marks.map(({ name, d }, index) => <path key={index} className={name} d={d} />)
}

interface PieceProps {
  id: string
  width: number
  height: number
  marks: Mark[]
}

/** Peça guardada para repetir com <use>, esticada até o tamanho de quem a usa. */
export function Piece({ id, width, height, marks }: PieceProps) {
  return (
    <symbol
      id={id}
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      overflow="visible"
    >
      {marks.map(({ name, d }, index) => (
        <path
          key={index}
          className={name}
          d={d}
          vectorEffect={name.startsWith('pencil__hatch') ? 'non-scaling-stroke' : undefined}
        />
      ))}
    </symbol>
  )
}

/** Peças comuns aos dois teclados; o que é só de um deles entra em children. */
export function KeyPieces({ id, children }: { id: string; children?: ReactNode }) {
  return (
    <svg className="key-pieces pencil" aria-hidden="true">
      <defs>
        {edges.map((marks, index) => (
          <Piece key={index} id={`${id}e${index}`} width={8} height={EDGE} marks={marks} />
        ))}
        {rims.map((marks, index) => (
          <Piece key={index} id={`${id}r${index}`} width={RIM} height={8} marks={marks} />
        ))}
        <pattern
          id={`${id}h`}
          width={TILE.width}
          height={TILE.height}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-48)"
        >
          <path className="key-hatch" d={hatch} />
        </pattern>
        <pattern
          id={`${id}o`}
          width={TILE.width}
          height={TILE.height}
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-48)"
        >
          <path className="key-hatch key-hatch--orange" d={hatch} />
        </pattern>
        {children}
      </defs>
    </svg>
  )
}

export function Drawing(props: SVGProps<SVGSVGElement>) {
  return <svg {...props} className={`pencil ${props.className}`} aria-hidden="true" />
}

interface WhiteKeyProps {
  id: string
  /** Escolhe as versões do traço, para teclas vizinhas não saírem iguais. */
  index: number
  /** Desenha também o lado esquerdo, para a tecla que não tem vizinha ali. */
  start?: boolean
}

/** Tecla branca: papel, frente com pouca hachura, contorno e a pintura laranja, que só aparece ao tocar. */
export function WhiteKey({ id, index, start }: WhiteKeyProps) {
  return (
    <Drawing className="white-key">
      <rect className="white-key__paper" x="2" height="100%" />
      <g className="white-key__lit">
        <rect className="white-key__wash" x="2" height="100%" />
        <rect x="2" height="100%" fill={`url(#${id}o)`} />
      </g>
      {/* A frente fica sempre à sombra e separa o tampo do fim da tecla. */}
      <svg className="white-key__front" y="100%" overflow="visible">
        <rect width="100%" y="-12" height="12" fill={`url(#${id}h)`} />
        <use href={`#${id}r${index % 3}`} y="-12" width="100%" height="8" />
        <use href={`#${id}r${(index + 1) % 3}`} y="-1" width="100%" height="8" />
      </svg>
      {start && <use className="white-key__start" href={`#${id}e2`} width="8" height="100%" />}
      <use href={`#${id}e${(index * 2) % 3}`} x="100%" width="8" height="100%" />
    </Drawing>
  )
}
