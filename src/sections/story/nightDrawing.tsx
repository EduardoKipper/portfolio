import { memo, type SVGProps } from 'react'
import { EYES, arms, body, bow, flames } from './nightArcher'
import { Arrival, Marks, Runner, StuckArrows } from './nightEscape'
import { EDGE, TILE, edge, passes, torchWindow } from './nightGraphite'
import {
  FOOT,
  fire,
  hills,
  moons,
  mountains,
  peaks,
  pineShapes,
  ruin,
  star,
  tower,
} from './nightShapes'
import {
  TURF,
  WORLD,
  backGrass,
  cover,
  coverTree,
  farTrees,
  frontGrass,
  hideouts,
  highStars,
  lowStars,
  nearTrees,
  stars,
  thicket,
  turfs,
  type Star,
  type Tree,
} from './nightTerrain'
import type { Mark } from './pencil'
import './pencil.css'

/*
 * Desenho da cena da noite em duas versões da mesma paisagem: a escura, sempre à vista e só em tons
 * de grafite, e a iluminada, em papel, que só aparece sob a tocha e é a única em que o arqueiro
 * existe. Cada peça é desenhada uma vez, em <defs>, e as duas a usam com a paleta delas, em
 * NightScene.css. As duas são memorizadas: enquanto a luz anda, só o olho e o estado mudam.
 */

const width = WORLD.right - WORLD.left

const svgProps = {
  viewBox: `${WORLD.left} 0 ${width} ${WORLD.height}`,
  preserveAspectRatio: 'xMidYMax slice',
  'aria-hidden': true,
  focusable: false,
} as const

/** Leva o arqueiro ao esconderijo dele; NightScene.css centra a tocha com base no mesmo ponto. */
const hideoutTransform = (index: number) => {
  const { x, y, scale } = hideouts[index] ?? hideouts[0]
  return `translate(${x} ${y}) scale(${scale})`
}

const TOWER = 'translate(1266 499) scale(1.1)'

/** Peça guardada em <defs>. */
const Piece = ({ id, of }: { id: string; of: Mark[] }) => (
  <g id={`night-${id}`}>
    <Marks of={of} />
  </g>
)

interface LayerProps extends SVGProps<SVGUseElement> {
  /** Peça a repetir, e também a camada: cada uma tem o seu papel e o seu grafite. */
  of: string
  tone?: string
}

/** Uma camada da paisagem, de longe para perto. */
function Layer({ of, tone = of, ...use }: LayerProps) {
  return (
    <g className={`night__${tone}`}>
      <use href={`#night-${of}`} {...use} />
    </g>
  )
}

function Pine({ x, y, scale, model }: Tree) {
  return <use href={`#night-pine-${model}`} transform={`translate(${x} ${y}) scale(${scale})`} />
}

const Leaves = ({ of: [bright, shaded] }: { of: [string, string] }) => (
  <>
    <path className="night__leaf night__leaf--shaded" d={shaded} />
    <path className="night__leaf" d={bright} />
  </>
)

/** Um trecho de capim, repetido até o fim do mundo e virado a cada vez. */
const Turf = ({ id }: { id: string }) =>
  turfs.map((x, index) => (
    <use
      key={x}
      href={`#night-${id}`}
      transform={index % 2 ? `translate(${x + TURF} 0) scale(-1 1)` : `translate(${x} 0)`}
    />
  ))

const Stars = ({ of, name }: { of: Star[]; name: string }) => (
  <g className={`night__stars night__stars--${name}`}>
    {of.map(({ x, y, r }, index) => (
      <use key={index} href="#night-star" transform={`translate(${x} ${y}) scale(${r})`} />
    ))}
  </g>
)

/** Tudo o que as duas versões usam. */
const Shapes = memo(function Shapes() {
  return (
    <svg className="night__shapes" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {pineShapes.map((marks, index) => (
          <Piece key={index} id={`pine-${index}`} of={marks} />
        ))}
        {mountains.map(({ marks, caps }, index) => (
          <g key={index} id={`night-mountain-${index}`}>
            <Marks of={marks} />
            <g className="night__snow">
              <Marks of={caps} />
            </g>
          </g>
        ))}
        <g id="night-range">
          {peaks.map(({ x, model, scale }) => (
            <use
              key={x}
              href={`#night-mountain-${model}`}
              transform={`translate(${x} ${FOOT}) scale(${scale} ${Math.abs(scale)})`}
            />
          ))}
        </g>
        <g id="night-woods-far">
          {farTrees.map((tree, index) => (
            <Pine key={index} {...tree} />
          ))}
        </g>
        <g id="night-woods-near">
          {nearTrees.map((tree, index) => (
            <Pine key={index} {...tree} />
          ))}
        </g>
        <Piece id="hill-far" of={hills.far} />
        <Piece id="hill-near" of={hills.near} />
        <Piece id="ruin" of={ruin} />
        <g id="night-tower" transform={TOWER}>
          <Marks of={tower} />
        </g>
        <g id="night-fire" transform={TOWER}>
          <Marks of={fire} />
        </g>
        <g id="night-turf-back">
          <Leaves of={backGrass} />
        </g>
        <g id="night-turf-front">
          <Leaves of={frontGrass} />
        </g>
        <g id="night-grass-back">
          <Turf id="turf-back" />
        </g>
        <g id="night-grass-front">
          <Turf id="turf-front" />
        </g>
        <g id="night-thicket">
          <Leaves of={thicket} />
        </g>
        <g id="night-cover">
          <Leaves of={cover} />
        </g>
        <path id="night-star" d={star} />
        {[2, 3, 4].map((r) => (
          <path key={r} id={`night-star-${r}`} d={star} transform={`scale(${r})`} />
        ))}
        <Piece id="moon-big" of={moons.big} />
        <Piece id="moon-small" of={moons.small} />
        <g id="night-sky">
          <Stars of={stars} name="wide" />
          <Stars of={lowStars} name="narrow" />
          <g className="night__moons">
            <g className="night__moon">
              <use href="#night-moon-big" transform="translate(620 258)" />
            </g>
            <g className="night__moon night__moon--small">
              <use href="#night-moon-small" transform="translate(694 200)" />
            </g>
          </g>
        </g>
        <clipPath id="night-torch-window" clipPathUnits="objectBoundingBox">
          <path d={torchWindow} />
        </clipPath>
      </defs>
    </svg>
  )
})

/** O papel coberto de grafite, atrás de tudo. */
export const Graphite = memo(function Graphite() {
  return (
    <svg className="night__graphite" aria-hidden="true" focusable="false">
      <pattern
        id="night-scribble"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-45)"
        {...TILE}
      >
        <path className="night__pass night__pass--dark" d={passes.dark} />
        <path className="night__pass night__pass--light" d={passes.light} />
        <path className="night__pass night__pass--bare" d={passes.bare} />
      </pattern>
      <rect className="night__coat" width="100%" height="100%" />
      <rect width="100%" height="100%" fill="url(#night-scribble)" />
    </svg>
  )
})

/** A borda do painel: o papel aparece onde os riscos não chegaram. */
export const Edge = memo(function Edge() {
  return (
    <svg className="night__edge" aria-hidden="true" focusable="false">
      <pattern
        id="night-shore"
        patternUnits="userSpaceOnUse"
        width={EDGE.long}
        height={EDGE.deep + 8}
      >
        <path d={edge} />
      </pattern>
      <rect
        id="night-side"
        className="night__side"
        width="6000"
        height={EDGE.deep}
        fill="url(#night-shore)"
      />
      <use href="#night-side" transform="matrix(0 1 1 0 0 0)" />
      <svg x="100%" y="100%" overflow="visible" aria-hidden="true" focusable="false">
        <use href="#night-side" transform="rotate(180)" />
        <use href="#night-side" transform="matrix(0 -1 -1 0 0 0)" />
      </svg>
    </svg>
  )
})

/** Céu, num desenho à parte: ele não acompanha a câmera. */
const Sky = ({ look }: { look: 'dark' | 'lit' }) => (
  <svg className={`night__drawing night__drawing--${look} pencil night__sky`} {...svgProps}>
    <use href="#night-sky" />
  </svg>
)

interface NightProps {
  /** Flechadas que ele já levou, de 0 a 3. */
  hits: number
}

const Fire = () => (
  <g className="night__window">
    <use href="#night-fire" />
  </g>
)

/**
 * A noite como todo mundo vê: ninguém no mato. `moves` conta as vezes em que ele mudou de lugar,
 * inclusive quando volta: cada uma risca um clarão.
 */
export const NightLandscape = memo(function NightLandscape({
  hits,
  moves,
}: NightProps & { moves: number }) {
  return (
    <>
      <Shapes />
      <svg className="night__heights" aria-hidden="true" focusable="false">
        {highStars.map(({ x, y, r }) => (
          <use key={x} href={`#night-star-${r}`} x={`${x}%`} y={`${y}%`} />
        ))}
      </svg>
      <Sky look="dark" />
      <svg className="night__drawing night__drawing--dark pencil night__camera" {...svgProps}>
        <Layer of="range" />
        <Layer of="woods-far" />
        <Layer of="hill-far" />
        <Layer of="tower" />
        <Fire />
        {hits === hideouts.length && <Runner />}
        <Layer of="woods-near" />
        <Layer of="hill-near" />
        <Layer of="grass-back" />
        <Layer of="thicket" />
        {moves > 0 && <Arrival key={moves} hits={hits} />}
        <Layer of="ruin" />
        <StuckArrows hits={hits} />
        <g className="night__peek" transform={hideoutTransform(0)}>
          <path className="night__eyes" d={EYES} />
        </g>
        <Layer of="grass-front" />
      </svg>
      {/* Última passada do lápis, por cima da paisagem e na mesma direção do céu */}
      <svg className="night__graphite night__graphite--over" aria-hidden="true" focusable="false">
        <rect width="100%" height="100%" fill="url(#night-scribble)" />
      </svg>
    </>
  )
})

/** O arqueiro inteiro; a silhueta dele também serve ao clarão da fuga. */
const Archer = memo(function Archer() {
  return (
    <g id="night-archer">
      <Marks of={body} />
      <path className="night__eyes" d={EYES} />
      <Marks of={bow} />
      <Marks of={arms} />
      <g className="night__flames">
        <Marks of={flames} />
      </g>
    </g>
  )
})

/** A mesma noite à luz da tocha, com quem estava lá o tempo todo. */
export const NightRevealed = memo(function NightRevealed({ hits }: NightProps) {
  const gone = hits === hideouts.length
  return (
    <>
      <Sky look="lit" />
      <svg className="night__drawing night__drawing--lit pencil night__camera" {...svgProps}>
        <Layer of="range" />
        <Layer of="woods-far" />
        <Layer of="hill-far" />
        <Layer of="tower" />
        <Fire />
        {gone && <Runner />}
        <Layer of="woods-near" />
        <Layer of="hill-near" />
        <Layer of="grass-back" />
        <Layer of="thicket" />
        {/* Depois da fuga ele continua aqui, sem aparecer: o clarão usa a silhueta dele. */}
        <g
          className="night__archer"
          transform={hideoutTransform(hits)}
          display={gone ? 'none' : undefined}
        >
          <Archer />
        </g>
        {hits === 0 && <Layer of="cover" />}
        {hits === 1 && (
          <g className="night__woods-near">
            <Pine {...coverTree} />
          </g>
        )}
        <Layer of="ruin" />
        <StuckArrows hits={hits} />
        <Layer of="grass-front" />
      </svg>
    </>
  )
})
