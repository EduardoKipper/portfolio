import { isoPoints } from './isometric'
import './IsoBox.css'

type Tone = 'ink' | 'steel' | 'orange'

interface BoxProps {
  x: number
  y: number
  z?: number
  w: number
  d: number
  h: number
  tone?: Tone
}

/** Bloco isométrico: só as três faces visíveis. */
export function Box({ x, y, z = 0, w, d, h, tone = 'ink' }: BoxProps) {
  const [x1, y1, z1] = [x + w, y + d, z + h]
  return (
    <g className={`iso iso--${tone}`}>
      <polygon
        className="iso__left"
        points={isoPoints([x, y1, z1], [x1, y1, z1], [x1, y1, z], [x, y1, z])}
      />
      <polygon
        className="iso__right"
        points={isoPoints([x1, y, z1], [x1, y1, z1], [x1, y1, z], [x1, y, z])}
      />
      <polygon
        className="iso__top"
        points={isoPoints([x, y, z1], [x1, y, z1], [x1, y1, z1], [x, y1, z1])}
      />
    </g>
  )
}
