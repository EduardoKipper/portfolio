import paper from '../styles/pencil/paper.webp'
import './PaperCut.css'

/** Formas dos recortes: cortes retos de tesoura, com as quinas dos desenhos do Eduardo. */
export type Cut = 'disc' | 'slab' | 'kite' | 'peak'

/** Pedaço de papel de desenho recortado atrás de um desenho. Decorativo; a posição vem da classe. */
export function PaperCut({ cut, className }: { cut: Cut; className: string }) {
  return <span className={`paper-cut paper-cut--${cut} ${className}`} aria-hidden="true" />
}

interface PaperPatternProps {
  id: string
  /** Lado do ladrilho em unidades do desenho: perto de 320 px na tela, como no resto do site. */
  tile: number
}

/** O mesmo papel dentro de um desenho em SVG, para usar em fill="url(#id)". */
export function PaperPattern({ id, tile }: PaperPatternProps) {
  return (
    <pattern id={id} width={tile} height={tile} patternUnits="userSpaceOnUse">
      <image href={paper} width={tile} height={tile} />
    </pattern>
  )
}
