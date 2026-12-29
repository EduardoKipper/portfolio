import type { CSSProperties } from 'react'
import arrow from '../../cursor/arrow-lit.svg'
import { hideouts, seeded, type Hideout } from './nightTerrain'

/*
 * Segredo da noite: a cada flechada o arqueiro vira luz e reaparece em outro esconderijo; na
 * terceira, foge mancando para a torre com a flecha no joelho. Os tempos estão em nightEscape.css.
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

/** Clarão breve no lugar em que ele reaparece. Fica atrás do capim. */
export function Arrival({ hits }: { hits: number }) {
  const { x, y, scale } = hideouts[hits] ?? HILLTOP
  return (
    <g className="night__arrival" transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="12" cy="-84" rx="150" ry="150" fill="url(#night-window-glow)" />
      <ellipse className="night__spark" cx="12" cy="-92" rx="9" ry="118" fill="url(#night-spark)" />
    </g>
  )
}

const emberSeed = seeded(11)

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

/** Ele vira brasa, se contrai numa faísca vertical e some, no esconderijo em que foi atingido. */
export function Vanish({ x, y, scale }: Hideout) {
  return (
    <div className="night__vanish" style={vars({ '--x': x, '--y': y, '--scale': scale })}>
      <svg
        className="night__ghost night__drawing--lit"
        viewBox="-130 -230 260 240"
        aria-hidden="true"
        focusable="false"
      >
        {/* Tudo vira laranja vivo; o que era claro no desenho fica quase branco. */}
        <filter
          id="night-blaze"
          filterUnits="userSpaceOnUse"
          x="-130"
          y="-230"
          width="260"
          height="240"
          colorInterpolationFilters="sRGB"
        >
          <feColorMatrix values="0 0 0 0 1  .3 .35 .06 0 .36  .4 .45 .08 0 .04  0 0 0 1 0" />
        </filter>
        <use href="#night-archer" filter="url(#night-blaze)" />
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
        <path d="M-6.4,-4C-7.4,8 -5.6,16 -4.4,24C-2,26.6 2.6,26.6 4.6,24C6.4,16 7.6,6 6.6,-4Z" />
        <g transform="translate(0 23)">
          <g className={`night__shin night__shin--${side}`}>
            <path d="M-4.4,-1C-6,7 -4,13 -3.4,18.6L-4,23L11,23C10.6,20 7,18.6 3.8,17C4.4,11 5.4,5 4.6,-1Z" />
            <path className="night__edge" d="M5,2C5.2,8 4.4,13 4,17L10,20.4" />
          </g>
          {hurt && (
            <g transform="translate(-1 -1) rotate(-70) scale(1.3)">
              <Arrow />
            </g>
          )}
        </g>
        <path className="night__edge" d="M7,-2C7.6,7 6.4,15 5,21.6" />
      </g>
    </g>
  )
}

/**
 * O arqueiro em fuga, de perfil, curvado e com a mão na perna ferida. Tem 100 unidades de altura,
 * com o chão em y = 0. A luz da janela, à frente dele, desenha a borda da silhueta.
 */
export function Runner() {
  return (
    <g className="night__runner">
      <ellipse
        className="night__backlight"
        cy="-34"
        rx="270"
        ry="110"
        fill="url(#night-backlight)"
      />
      <g className="night__limp">
        <g transform="translate(19 -73)">
          <g className="night__swing">
            <path className="night__limb" d="M0,0L7,14L21,11" />
            <path className="night__edge" d="M10,10.4L21,7.8" />
          </g>
        </g>
        <Leg />
        <Leg hurt />
        <g transform="translate(12 -80)">
          <path
            className="night__cloak"
            d="M2,0C-9,1 -18,10 -25,22C-32,33 -42,41 -57,43C-51,47.4 -44,48.6 -37,47.4C-41,52.6 -47,55.6 -54,56.6C-43,60.6 -31,58 -23,50C-13,41 -5,28 3,14Z"
          />
        </g>
        <path d="M8,-80C16,-83 25,-80 27,-73C28.4,-65 23,-54 16,-46L15.4,-38L12,-33L-9,-32L-12,-38C-12,-50 -5,-68 2,-77Z" />
        <path d="M36.4,-95.6C33,-101.6 27,-104 20.6,-103C13,-101.6 6,-97.4 0.6,-91C5,-90.8 7.6,-88.6 7.6,-84.6C7.6,-81.4 6,-78.6 3,-75.6C12,-71 23,-71.4 29,-76C29.4,-78.6 30.8,-80.6 32.6,-82.2C34,-84.4 34.2,-87 33.4,-89.6C34.2,-91.8 35.2,-93.6 36.4,-95.6Z" />
        <path
          className="night__edge"
          d="M14,-101.4C16.2,-102.3 18.4,-102.8 20.6,-103C27,-104 33,-101.6 36.4,-95.6C35.2,-93.6 34.2,-91.8 33.4,-89.6M28.6,-73.6C28.8,-66 25,-59 21,-53"
        />
        <path className="night__runner-eye" d="M27.6,-91.8L32.6,-89.8L28.6,-88.6Z" />
        <g transform="translate(16 -74)">
          <g className="night__hand">
            <path className="night__limb" d="M0,0L6,21L-3,41" />
            <path className="night__edge" d="M4.4,1L9.6,21L1.4,39.6" />
          </g>
        </g>
      </g>
    </g>
  )
}
