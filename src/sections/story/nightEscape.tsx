import type { CSSProperties } from 'react'
import arrow from '../../cursor/arrow-lit.svg'
import { randomFrom } from './cityGeometry'
import { cloak, farArm, hood, nearArm, shin, thigh, trunk } from './nightRunner'
import { hideouts, type Hideout } from './nightTerrain'
import { sketch, type Dot, type Mark } from './pencil'

/*
 * Segredo da noite: a cada flechada o arqueiro vira um risco laranja e reaparece em outro
 * esconderijo; na terceira, foge mancando para a torre com a flecha no joelho. Os tempos estão em
 * nightEscape.css.
 */

const vars = (values: Record<`--${string}`, number>) => values as CSSProperties

/** A flecha é a mesma do cursor: 32 × 32, com a ponta em (2, 2) e a cauda para baixo e à direita. */
function Arrow() {
  return <image href={arrow} x="-2" y="-2" width="32" height="32" />
}

/** Altura do chão, dentro do capim, em que as flechas entram. */
const SOIL = 689

/** Flechas cravadas onde ele estava. A terceira não fica: vai embora no joelho dele. */
export function StuckArrows({ hits }: { hits: number }) {
  return hideouts.slice(0, Math.min(hits, hideouts.length - 1)).map(({ x }, index) => (
    <g key={index} transform={`translate(${x + 8} ${SOIL}) rotate(-108) scale(1.5)`}>
      <g className="night__arrow">
        <Arrow />
      </g>
    </g>
  ))
}

/** Onde ele reaparece depois da terceira flechada: no alto do morro, à vista de todos. */
const HILLTOP: Hideout = { x: 1048, y: 510, scale: 0.42 }

/** Traços de uma peça, na ordem em que foram riscados. */
export const Marks = ({ of }: { of: Mark[] }) =>
  of.map(({ name, d }, index) => <path key={index} className={name} d={d} />)

/** Riscos em volta de (0, 0), como o brilho de uma faísca de quadrinho. */
const burst = sketch(17, (pencil) => {
  for (let ray = 0; ray < 14; ray += 1) {
    const angle = (ray / 14) * Math.PI * 2 + (ray % 3) * 0.06
    const [from, to] = [58 + (ray % 2) * 14, 104 + ((ray * 5) % 4) * 14]
    const at = (reach: number): Dot => [Math.cos(angle) * reach, Math.sin(angle) * reach]
    pencil.line([at(from), at(to)], { orange: true, weight: 1.2 })
  }
})

/** Clarão breve no lugar em que ele reaparece. Fica atrás do capim. */
export function Arrival({ hits }: { hits: number }) {
  const { x, y, scale } = hideouts[hits] ?? HILLTOP
  return (
    <g className="night__arrival" transform={`translate(${x} ${y}) scale(${scale})`}>
      <g transform="translate(12 -88)">
        <Marks of={burst} />
      </g>
      <path className="night__spark" d="M12-214l5 88l3 38l-4 46l-4 50l-4-52l-3-44l3-40z" />
    </g>
  )
}

const emberSeed = randomFrom(11)

/** Fagulhas que sobram dele: de onde saem e para onde vão, em relação ao pé do arqueiro. */
const embers = Array.from({ length: 24 }, () => {
  const spread = (emberSeed() - 0.5) * 2
  const height = -10 - emberSeed() * 170
  return {
    '--x': Math.round(12 + spread * 9),
    '--y': Math.round(height),
    '--to-x': Math.round(12 + spread * 78 + 14),
    '--to-y': Math.round(height - 20 - emberSeed() * 70),
    '--size': Math.round((0.6 + emberSeed() * 0.8) * 10) / 10,
    '--wait': Math.round(emberSeed() * 180),
  }
})

/** Ele vira lápis laranja, se fecha num risco vertical e some, no esconderijo em que foi atingido. */
export function Vanish({ x, y, scale }: Hideout) {
  return (
    <div className="night__vanish" style={vars({ '--x': x, '--y': y, '--scale': scale })}>
      <svg
        className="night__ghost pencil"
        viewBox="-130 -230 260 240"
        aria-hidden="true"
        focusable="false"
      >
        <use href="#night-archer" />
      </svg>
      <i className="night__streak" />
      {embers.map((ember, index) => (
        <i key={index} className="night__ember" style={vars(ember)} />
      ))}
    </div>
  )
}

/** Perna com a origem no quadril; o joelho dobra em (0, 23). A ferida leva a flecha. */
function Leg({ hurt = false }: { hurt?: boolean }) {
  const side = hurt ? 'hurt' : 'good'
  return (
    <g transform="translate(0 -46)">
      <g className={`night__thigh night__thigh--${side}`}>
        <g transform="translate(0 23)">
          <g className={`night__shin night__shin--${side}`}>
            <Marks of={shin} />
          </g>
          {hurt && (
            <g transform="translate(-1 -1) rotate(-70) scale(1.3)">
              <Arrow />
            </g>
          )}
        </g>
        <Marks of={thigh} />
      </g>
    </g>
  )
}

/** O arqueiro em fuga, de perfil, curvado e com a mão na perna ferida. */
export function Runner() {
  return (
    <g className="night__runner">
      <g className="night__limp">
        <g transform="translate(19 -73)">
          <g className="night__swing">
            <Marks of={farArm} />
          </g>
        </g>
        <Leg />
        <Leg hurt />
        <g transform="translate(12 -80)">
          <g className="night__cloak">
            <Marks of={cloak} />
          </g>
        </g>
        <Marks of={trunk} />
        <Marks of={hood} />
        <g transform="translate(16 -74)">
          <g className="night__hand">
            <Marks of={nearArm} />
          </g>
        </g>
      </g>
    </g>
  )
}
