import { memo } from 'react'
import { Arrival, Runner, StuckArrows } from './nightEscape'
import {
  WORLD,
  backGrass,
  coverTrees,
  farHill,
  farTrees,
  frontGrass,
  hideouts,
  highStars,
  lowStars,
  nearHill,
  nearTrees,
  pines,
  range,
  ruin,
  stars,
  thicket,
  type Star,
  type Tree,
} from './nightTerrain'

/*
 * Desenho da cena da noite em duas versões da mesma paisagem: a escura, sempre à vista, e a
 * iluminada, que só aparece sob a tocha e é a única em que o arqueiro existe. A geometria é
 * definida uma vez, na versão escura; as cores de cada uma estão em NightScene.css.
 * As duas são memorizadas: enquanto a luz anda, só o olho e o estado mudam. Uma flechada (`hits`)
 * muda o arqueiro de lugar nas duas; as partes grandes, que nunca mudam, também são memorizadas,
 * para a resposta vir na hora.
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

const TOWER = 'translate(1266 499) scale(1.14)'

function Woods({ trees, ...group }: { id?: string; className?: string; trees: Tree[] }) {
  return (
    <g {...group}>
      {trees.map(({ x, y, scale, model }, index) => (
        <use
          key={index}
          href={`#night-pine-${model}`}
          transform={`translate(${x} ${y}) scale(${scale})`}
        />
      ))}
    </g>
  )
}

/** Formas usadas pelas duas versões. */
const Shapes = memo(function Shapes() {
  return (
    <defs>
      {pines.map((d, index) => (
        <path key={index} id={`night-pine-${index}`} d={d} />
      ))}
      <Woods id="night-woods-far" trees={farTrees} />
      <Woods id="night-woods-near" trees={nearTrees} />
      <path id="night-hill-far" d={farHill} />
      <path id="night-hill-near" d={nearHill} />
      <path id="night-grass-back" d={backGrass} />
      <path id="night-grass-front" d={frontGrass} />
      <path id="night-thicket" d={thicket} />
    </defs>
  )
})

/**
 * Torre em ruína, com o alto da direita desabado e uma janela acesa. Os contornos ficam abertos
 * embaixo: a pedra nasce do chão.
 */
function Tower() {
  return (
    <g transform={TOWER}>
      <path
        className="night__tower-inside"
        d="M0,-98L7,-108L13,-106L18,-109L23,-104L24,-60L0,-60Z"
      />
      <path
        className="night__tower-wall"
        d="M-26,3L-27,-40L-36,-41L-37,-34L-47,-33L-48,-24L-58,-25L-60,-15L-72,-14L-74,-5L-86,-3L-91,5"
      />
      <path
        className="night__tower-body"
        d="M-28,5L-25,-92L-27,-94L-27,-116L-19,-117L-18.6,-107L-11,-108L-10.6,-119L-2,-119.6L-1.6,-109L4,-108.6L6,-101L12,-98L12.6,-90L18,-87L18.6,-76L23.4,-72L27,5"
      />
      <path
        className="night__tower-courses"
        d="M-27,-101C-18,-98 -4,-98 5.6,-100M-26,-90C-14,-86.6 4,-86.6 18,-87M-26,-80C-12,-76 8,-76 18.4,-77.4M-26,-68C-12,-64 12,-64 23.6,-66M-26.4,-55C-12,-51 12,-51 24,-53M-26.8,-42C-12,-38 12,-38 24.6,-40M-27,-29C-12,-25 12,-25 25,-27M-27.4,-16C-12,-12 12,-12 25.6,-14M-6,-108V-99M-18,-99V-88M0,-98V-87M-12,-88V-77M8,-87V-76M-20,-79V-66M0,-77V-64M15,-76V-64M8,-64V-51M-16,-65V-52M-22,-54V-41M-4,-51V-38M14,-51V-39M-12,-39V-26M6,-38V-25M-20,-28V-15M0,-25V-12M16,-26V-13M-10,-12V2M-34,-34V-22M-44,-32V-20M-27,-22L-57,-20M-27,-8L-72,-6M-38,-21V-8M-52,-20V-7M-46,-7V4M-32,-7V4"
      />
      <path className="night__tower-door" d="M1.6,5V-16C1.6,-29.6 18.6,-29.6 18.6,-16V5" />
      <path
        className="night__tower-wall"
        d="M31,5L32,-1L40,-3L43,5M45,6L46,2L53,3L54,8M-103,5L-102,1L-96,2L-95,5"
      />
      <g className="night__window">
        <circle cx="-5" cy="-65" r="52" fill="url(#night-window-glow)" />
        <path d="M-9,-58V-68C-9,-74 -1,-74 -1,-68V-58Z" />
      </g>
    </g>
  )
}

/** Pedaço do muro do castelo, já em primeiro plano. */
function Ruin() {
  return (
    <>
      <path className="night__ruin" d={ruin.wall} />
      <path className="night__ruin-courses" d={ruin.courses} />
    </>
  )
}

function Stars({ stars, className }: { stars: Star[]; className: string }) {
  return (
    <g className={className}>
      {stars.map(({ x, y, r, opacity }, index) => (
        <circle key={index} cx={x} cy={y} r={r} opacity={opacity} />
      ))}
    </g>
  )
}

/** Lua quase cheia: manchas no disco e a sombra fina do lado oposto ao da luz. */
function Moon({ x, y, r, className }: { x: number; y: number; r: number; className: string }) {
  return (
    <g className={className} transform={`translate(${x} ${y}) scale(${r / 44})`}>
      <circle r="44" />
      <path
        className="night__moon-sea"
        d="M-8,-30C2,-36 16,-30 17,-20C18,-11 9,-9 2,-12C-6,-10 -16,-18 -8,-30ZM-31,-8C-26,-16 -14,-14 -10,-5C-7,4 -15,10 -23,8C-32,8 -36,0 -31,-8ZM8,6C16,0 28,6 28,16C27,26 16,28 8,23C0,20 1,11 8,6ZM-14,22C-9,18 -2,22 -3,28C-5,33 -13,33 -16,29C-18,26 -17,24 -14,22ZM27,-14C31,-17 36,-13 35,-8C33,-4 27,-5 26,-9Z"
      />
      <path
        className="night__moon-shade"
        d="M-25,-36.2A44,44 0 0 0 -4,43.8A52,52 0 0 1 -25,-36.2Z"
      />
    </g>
  )
}

/** Estrelas e luas, num desenho à parte: o céu não acompanha a câmera. */
const Sky = memo(function Sky() {
  return (
    <>
      <svg className="night__heights" aria-hidden="true" focusable="false">
        {highStars.map(({ x, y, r, opacity }, index) => (
          <circle key={index} cx={`${x}%`} cy={`${y}%`} r={r} opacity={opacity} />
        ))}
      </svg>
      <svg className="night__drawing night__drawing--dark night__sky" {...svgProps}>
        <radialGradient id="night-moonlight">
          <stop offset="0.3" stopColor="var(--paper)" stopOpacity="0.07" />
          <stop offset="1" stopColor="var(--paper)" stopOpacity="0" />
        </radialGradient>
        <Stars stars={stars} className="night__stars night__stars--wide" />
        <Stars stars={lowStars} className="night__stars night__stars--narrow" />
        <g className="night__moons">
          <circle cx="626" cy="252" r="120" fill="url(#night-moonlight)" />
          <Moon x={626} y={252} r={44} className="night__moon" />
          <Moon x={698} y={198} r={14} className="night__moon night__moon--small" />
        </g>
      </svg>
    </>
  )
})

function Eyes() {
  return (
    <path
      className="night__eyes"
      d="M12.2,-146.9C14.4,-147.4 16.7,-146.6 18.1,-144.8C16,-144.1 13.5,-144.8 12.2,-146.9ZM20.7,-145.1C21.3,-147.2 22.7,-148.4 24.8,-148.2C24.4,-146.2 23,-145 20.7,-145.1Z"
    />
  )
}

interface NightProps {
  /** Flechadas que ele já levou, de 0 a 3. */
  hits: number
}

/**
 * A noite como todo mundo vê: ninguém no mato. `moves` conta as vezes em que ele mudou de lugar,
 * inclusive quando volta: cada uma acende um clarão.
 */
export const NightLandscape = memo(function NightLandscape({
  hits,
  moves,
}: NightProps & { moves: number }) {
  return (
    <>
      <Sky />
      <svg className="night__drawing night__drawing--dark night__camera" {...svgProps}>
        <Shapes />
        <defs>
          <linearGradient id="night-haze" x2="0" y2="1">
            <stop offset="0" stopColor="var(--night-haze)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--night-haze)" />
          </linearGradient>
          <linearGradient id="night-mist" x2="0" y2="1">
            <stop offset="0" stopColor="var(--night-haze)" stopOpacity="0" />
            <stop offset="0.6" stopColor="var(--night-haze)" stopOpacity="0.7" />
            <stop offset="1" stopColor="var(--night-haze)" stopOpacity="0" />
          </linearGradient>
          {/* Faísca vertical do clarão */}
          <radialGradient id="night-spark">
            <stop offset="0" stopColor="var(--paper)" />
            <stop offset="0.3" stopColor="var(--orange-light)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--orange)" stopOpacity="0" />
          </radialGradient>
          {/* Névoa clara atrás do fugitivo */}
          <radialGradient id="night-backlight">
            <stop offset="0" stopColor="var(--paper)" stopOpacity="0.2" />
            <stop offset="0.45" stopColor="var(--paper)" stopOpacity="0.1" />
            <stop offset="1" stopColor="var(--paper)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="night-window-glow">
            <stop offset="0" stopColor="var(--orange)" stopOpacity="0.5" />
            <stop offset="0.35" stopColor="var(--orange)" stopOpacity="0.16" />
            <stop offset="1" stopColor="var(--orange)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect
          x={WORLD.left}
          y="300"
          width={width}
          height="300"
          fill="url(#night-haze)"
          opacity="0.5"
        />
        <path className="night__range" d={range.ridge} />
        <path className="night__range-light" d={range.light} fillRule="evenodd" />
        <path className="night__range-snow" d={range.snow} />
        <rect x={WORLD.left} y="430" width={width} height="150" fill="url(#night-haze)" />
        <use href="#night-woods-far" className="night__woods-far" />
        <use href="#night-hill-far" className="night__hill-far" />
        <Tower />
        {hits === hideouts.length && <Runner />}
        <use href="#night-woods-near" className="night__woods-near" />
        <use href="#night-hill-near" className="night__hill-near" />
        <rect x={WORLD.left} y="590" width={width} height="110" fill="url(#night-mist)" />
        <use href="#night-grass-back" className="night__grass-back" />
        <use href="#night-thicket" className="night__thicket" />
        {moves > 0 && <Arrival key={moves} hits={hits} />}
        <Ruin />
        <StuckArrows hits={hits} />
        <g className="night__peek" transform={hideoutTransform(0)}>
          <circle cx="18" cy="-146" r="22" fill="url(#night-window-glow)" opacity="0.5" />
          <Eyes />
        </g>
        <use href="#night-grass-front" className="night__grass-front" />
      </svg>
    </>
  )
})

/** Linha do arco, para o brilho em volta dele. */
const BOW =
  'M70,-80C61,-73 62,-67 67,-62C79,-49 86,-31 83.4,-10V10C86,31 79,49 67,62C62,67 61,73 70,80'
/** Lâmina de cima; a de baixo é o espelho dela. */
const LIMB =
  'M81,1V-9C82.6,-31 76.4,-50 63.4,-64.6C59.6,-70 62.6,-77.6 73.4,-84C67.6,-77 66,-71.6 68,-67.4C82,-51.6 88.8,-31.6 86.4,-9V1Z'

/** Área do brilho desfocado do arco, nas unidades dele. */
const bowArea = { filterUnits: 'userSpaceOnUse', x: 20, y: -125, width: 120, height: 250 } as const

/** Labaredas do arco conjurado: sobem pelo lado de fora das duas lâminas. */
const FLAMES =
  'M86,-24C93,-29 95,-38 90.6,-50C89.6,-42 86.6,-38 82,-35ZM76.6,-53C82,-58.6 82.4,-66 78,-75C77,-68 74,-65 69.4,-63ZM86.4,34C93.6,30 97,22 94.6,10C92.4,18 90,21 87.4,23ZM79.4,54C87.6,50 92.4,42 91.4,31C88.4,38 85.6,41 82.8,43Z'

/** Faíscas soltas: [x, y, raio]. */
const sparks = [
  [116, -186, 1.2],
  [108, -201, 0.8],
  [124, -170, 0.8],
  [98, -212, 1],
  [121, -112, 1],
  [110, -88, 1.2],
  [124, -98, 0.7],
  [84, -220, 0.8],
] as const

/** Arco e flecha na linha da mira; a origem é a mão que puxa a corda. */
function Bow() {
  return (
    <g transform="translate(21 -127) rotate(-9)">
      <path className="night__shaft" d="M0,0H110" />
      <path className="night__hot" d="M107,-3L121,0L107,3L110,0Z" />
      <path className="night__feather" d="M4,-1L8,-4.6L20,-4.2L23.4,-1ZM4,1L8,4.6L20,4.2L23.4,1Z" />
      <g className="night__aura">
        <path d={BOW} strokeWidth="16" filter="url(#night-blur-wide)" opacity="0.5" />
        <path d={BOW} strokeWidth="7" filter="url(#night-blur-tight)" opacity="0.7" />
      </g>
      <path className="night__flames" d={FLAMES} />
      <path className="night__string" d="M63,-70.6L0,0L63,70.6" />
      <path className="night__bow" d={LIMB} />
      <path className="night__bow" d={LIMB} transform="scale(1 -1)" />
      <path
        className="night__core"
        d="M65.4,-67C78.8,-52 85.4,-32 83.6,-10V10C85.4,32 78.8,52 65.4,67"
      />
    </g>
  )
}

/** Pedaço de roupa: couro (1), capa (2), túnica (3) ou manto (4). */
function Cloth({ tone, d }: { tone: 1 | 2 | 3 | 4; d: string }) {
  return <path className="night__cloth" fill={`url(#night-cloth-${tone})`} d={d} />
}

/**
 * Arqueiro ajoelhado, com o arco armado. Destro: o braço esquerdo segura o arco e a mão direita
 * puxa a corda. Unidades próprias, com o chão em y = 0; pintado de trás para a frente.
 */
const Archer = memo(function Archer() {
  return (
    <g id="night-archer">
      {/* Capa */}
      <Cloth
        tone={2}
        d="M-14,-126C-33,-121 -43,-106 -48,-88C-55,-64 -66,-45 -83,-29C-94,-19 -107,-14 -123,-15C-115,-9 -107,-7 -99,-7L-107,-2C-96,0 -86,-2 -78,-5L-73,0L-50,-4L-34,0L-8,-2L6,-60Z"
      />
      <path
        className="night__fold"
        d="M-37,-106C-44,-74 -58,-42 -90,-11M-33,-100C-37,-68 -47,-36 -68,-6M-29,-92C-31,-62 -36,-34 -48,-8"
      />

      {/* Pernas: a de trás ajoelhada, a da frente dobrada */}
      <Cloth
        tone={1}
        d="M-14,-13C-30,-15 -46,-14 -58,-14C-64,-18 -70,-18 -72,-13C-73,-7 -72,-3 -70,0L-20,0C-12,-2 -10,-9 -14,-13Z"
      />
      <Cloth
        tone={3}
        d="M-31,-62L-6,-56C-8,-38 -10,-20 -11,-8C-17,-1 -29,-1 -33,-9C-36,-26 -34,-44 -31,-62ZM42,-65C48,-54 47,-34 43,-12L29,-12C27,-30 25,-44 27,-55Z"
      />
      <Cloth
        tone={1}
        d="M25,-40C32,-37 41,-37 48,-40C47,-30 45,-20 43,-12C48,-8 55,-7 61,-4C63,-2 62,0 59,0L26,0C26,-8 28,-14 27,-24Z"
      />
      <Cloth
        tone={4}
        d="M-12,-66C6,-72 26,-74 38,-70C46,-67 48,-58 43,-52C32,-47 10,-44 -12,-44Z"
      />

      {/* Túnica e cinto */}
      <Cloth
        tone={3}
        d="M-22,-112C-27,-96 -31,-80 -31,-62L4,-59C11,-74 20,-90 26,-108ZM-32,-67L6,-64C17,-63 28,-60 34,-54C27,-50 20,-51 15,-47C13,-41 8,-37 3,-33C-3,-36 -8,-39 -13,-35C-19,-30 -28,-31 -36,-36C-37,-48 -35,-58 -32,-67Z"
      />
      <path
        className="night__fold"
        d="M-14,-98C-10,-88 -4,-78 2,-70M10,-90C8,-84 6,-78 4,-73M-20,-62C-22,-54 -24,-46 -24,-38M-6,-61C-4,-54 -3,-47 -2,-40M5,-61C10,-57 14,-54 18,-50M25.6,-34C32,-31 41,-31 47.4,-34"
      />
      <Cloth tone={1} d="M-32,-72L7,-68L5.6,-62L-33,-66Z" />
      <path
        className="night__buckle"
        fillRule="evenodd"
        d="M-6,-70.4L0,-69.8L-0.6,-64.4L-6.6,-65ZM-4.4,-68.8L-4.8,-66.4L-2,-66.1L-1.6,-68.5Z"
      />

      {/* Braço que segura o arco */}
      <Cloth
        tone={3}
        d="M18,-121C32,-122.6 46,-125.4 59,-128.6L62.4,-116C51,-110.4 38,-105.4 26,-101.4Z"
      />
      <Cloth
        tone={1}
        d="M57,-129C70,-131.4 82,-133.8 95,-135.8L97,-126.6C87,-121.6 75,-117 62,-113.4C57,-116.4 55,-124 57,-129Z"
      />
      <path
        className="night__fold"
        d="M66,-130.6L71,-117.4M75,-132.4L80,-120.6M84,-134L88,-123.6"
      />

      {/* Manto e capuz */}
      <Cloth
        tone={4}
        d="M22,-126C29,-122 34,-115 34,-106C25,-103 15,-98 8,-89C-2,-97 -16,-100 -33,-97C-34,-109 -29,-120 -18,-127Z"
      />
      <path
        className="night__fold"
        d="M-22,-120C-24,-113 -24,-106 -23,-99M-6,-119C-5,-110 -1,-102 5,-94M17,-119C19,-112 18,-105 15,-99"
      />
      <Cloth
        tone={3}
        d="M22,-125C29,-132 32,-146 28,-157C22,-165 12,-169.4 2,-168.6C-7,-168 -15,-164 -24,-155.6C-16,-156 -11,-152 -10.6,-146C-10,-138 -12,-130 -20,-124C-8,-119 11,-119 22,-125Z"
      />
      <path
        className="night__fold"
        d="M-13,-160C-3,-164 6,-162 12,-157M-9,-146C-5,-138 -1,-130 6,-124"
      />
      <path
        className="night__face"
        d="M25.6,-155C16,-159.4 9,-153.4 8,-144C7.4,-135 11,-127.4 19,-126C25.6,-132 29,-145 25.6,-155Z"
      />
      <Eyes />

      <Bow />
      <Cloth
        tone={1}
        d="M97,-138.2C101,-140.6 106,-140.6 108.6,-138.2C110.2,-134 110.2,-128 108.6,-123.6C104.6,-121.4 99.6,-121.4 97,-124C94,-128 94,-134 97,-138.2Z"
      />
      <path
        className="night__rim night__rim--thin"
        d="M102.6,-136.8L108.6,-137.4M102.8,-132.8L109.6,-133.4M102.8,-128.8L109.6,-129.2M102.6,-125L108.6,-125.2"
      />

      {/* Braço que puxa a corda */}
      <Cloth
        tone={3}
        d="M-18,-122C-26,-127 -34,-131 -40,-131C-45,-127 -43,-119 -38,-114C-32,-107 -24,-102 -15,-100C-10,-106 -12,-116 -18,-122Z"
      />
      <Cloth
        tone={1}
        d="M-42,-133C-30,-138.6 -10,-136.4 10,-132.4L10.4,-124.4C-6,-121 -26,-117 -39,-118C-46,-121.6 -47.6,-129 -42,-133Z"
      />
      <path className="night__fold" d="M-14,-136L-13,-120.8M-6,-135.2L-5,-122M2,-133.8L3,-123.2" />
      <Cloth
        tone={2}
        d="M9,-133C13,-135 18,-134.4 22,-131.4C23.6,-129 23,-126 21,-123.6C17,-121.6 12.6,-121.8 9.4,-123.6Z"
      />
      <path className="night__fold" d="M16.6,-130L22.6,-129.2M16.4,-126.6L22,-126" />

      {/* Bordas acesas pelo arco */}
      <path
        className="night__rim"
        d="M23,-126C29.4,-133.4 32,-146 28,-157C22,-165 12,-169.4 2,-168.6M28.6,-121.6C32,-117.4 34,-112 34,-106M35,-123.4C44,-125 52,-126.8 59,-128.6M59,-129.4C71,-131.7 83,-134 95,-135.8M8,-70.4C20,-73 30,-72.6 38,-70C46,-67 48,-58 44,-52.6M46.8,-50V-41M47.6,-38C46.6,-29 45,-20 43,-12C48,-8 55,-7 61,-4M-40,-134C-28,-138.4 -10,-136.4 9,-132.8"
      />
      <g className="night__sparks">
        {sparks.map(([cx, cy, r], index) => (
          <circle key={index} cx={cx} cy={cy} r={r} />
        ))}
      </g>
    </g>
  )
})

/** A mesma noite à luz da tocha, com quem estava lá o tempo todo. */
export const NightRevealed = memo(function NightRevealed({ hits }: NightProps) {
  const gone = hits === hideouts.length
  return (
    <svg className="night__drawing night__drawing--lit night__camera" {...svgProps}>
      <defs>
        <radialGradient id="night-bow-glow">
          <stop offset="0" stopColor="var(--orange)" stopOpacity="0.46" />
          <stop offset="0.45" stopColor="var(--orange)" stopOpacity="0.26" />
          <stop offset="1" stopColor="var(--orange)" stopOpacity="0" />
        </radialGradient>
        {/* Panos: claros do lado do arco, escuros nas costas */}
        {[1, 2, 3, 4].map((tone) => (
          <linearGradient
            key={tone}
            id={`night-cloth-${tone}`}
            gradientUnits="userSpaceOnUse"
            x1="-70"
            x2="60"
            y1="0"
            y2="0"
          >
            <stop offset="0" stopColor={`var(--night-cloth-${tone}-shade)`} />
            <stop offset="1" stopColor={`var(--night-cloth-${tone}-light)`} />
          </linearGradient>
        ))}
        <filter id="night-blur-wide" {...bowArea}>
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="night-blur-tight" {...bowArea}>
          <feGaussianBlur stdDeviation="2" />
        </filter>
        <linearGradient id="night-soil" x2="0" y2="1">
          <stop offset="0" stopColor="var(--ink)" stopOpacity="0" />
          <stop offset="1" stopColor="var(--ink)" />
        </linearGradient>
      </defs>
      <use href="#night-woods-far" className="night__woods-far" />
      <use href="#night-hill-far" className="night__hill-far" />
      <Tower />
      {gone && <Runner />}
      <use href="#night-woods-near" className="night__woods-near" />
      <use href="#night-hill-near" className="night__hill-near" />
      <use href="#night-grass-back" className="night__grass-back" />
      <use href="#night-thicket" className="night__thicket" />
      {/* Depois da fuga ele continua aqui, sem aparecer: o clarão usa a silhueta dele. */}
      <g transform={hideoutTransform(hits)} display={gone ? 'none' : undefined}>
        <ellipse cx="44" cy="-120" rx="179" ry="147" fill="url(#night-bow-glow)" />
        <Archer />
      </g>
      {hits === 1 && <Woods trees={coverTrees} className="night__woods-near" />}
      <Ruin />
      <StuckArrows hits={hits} />
      <use href="#night-grass-front" className="night__grass-front" />
      <rect x={WORLD.left} y="650" width={width} height="50" fill="url(#night-soil)" />
    </svg>
  )
})
