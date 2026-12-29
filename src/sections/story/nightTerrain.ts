/*
 * Relevo e vegetação da cena da noite, como caminhos de SVG. É tudo determinístico: o pré-render e
 * o navegador precisam desenhar exatamente a mesma paisagem.
 */

type Point = readonly [x: number, y: number]
type Random = () => number

/** São 1600 unidades no meio da cena e 500 de sobra em cada lado, para as telas largas. */
export const WORLD = { left: -500, right: 2100, height: 700 } as const

/** Gerador inteiro mulberry32. */
export function seeded(seed: number): Random {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const round = (value: number) => Math.round(value * 10) / 10

const outline = (points: Point[]) =>
  `M${points.map(([x, y]) => `${round(x)},${round(y)}`).join('L')}Z`

/** Quebra o segmento em degraus irregulares, como rocha. Devolve os pontos depois de `from`. */
function crag(from: Point, to: Point, depth: number, random: Random): Point[] {
  if (depth === 0) return [to]
  const at = 0.36 + random() * 0.28
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const size = Math.abs(dx) + Math.abs(dy) * 0.4
  const middle: Point = [
    from[0] + dx * at + (random() - 0.5) * size * 0.1,
    from[1] + dy * at + (random() - 0.5) * size * 0.22,
  ]
  return [...crag(from, middle, depth - 1, random), ...crag(middle, to, depth - 1, random)]
}

/* ---- Serra ---- */

/** Linha da serra, alternando vale e pico, da esquerda para a direita. */
const skyline: Point[] = [
  [-500, 462],
  [-420, 398],
  [-334, 452],
  [-232, 350],
  [-128, 448],
  [-52, 396],
  [32, 452],
  [104, 402],
  [168, 424],
  [352, 262],
  [532, 440],
  [604, 384],
  [704, 456],
  [796, 416],
  [884, 462],
  [1004, 402],
  [1104, 466],
  [1176, 432],
  [1290, 474],
  [1420, 408],
  [1524, 462],
  [1622, 372],
  [1744, 454],
  [1838, 400],
  [1930, 458],
  [2030, 372],
  [2100, 430],
]

/** Onde a névoa engole o pé das montanhas. */
const FOOT = 600
/** A face clara de cada pico é a que olha para a lua. */
const MOON_X = 640

function buildRange() {
  const random = seeded(19)
  const slopes = skyline
    .slice(1)
    .map((point, index) => crag(skyline[index], point, index === 8 || index === 9 ? 4 : 3, random))
  let light = ''
  let snow = ''

  for (let index = 1; index < skyline.length - 1; index += 2) {
    const apex = skyline[index]
    const turn = apex[0] < MOON_X ? 1 : -1
    const valley = skyline[index + turn]
    // Do pico ao vale pelo lado iluminado.
    const slope =
      turn > 0 ? slopes[index] : [...slopes[index - 1].slice(0, -1).toReversed(), valley]
    const height = FOOT - apex[1]
    const run = Math.abs(valley[0] - apex[0])
    const elbow: Point = [apex[0] - turn * height * 0.08, apex[1] + height * 0.4]
    const spine = [
      ...crag(apex, elbow, 2, random),
      ...crag(elbow, [apex[0] + turn * height * 0.1, FOOT], 2, random),
    ]
    light += outline([apex, ...slope, [valley[0] - turn * 14, FOOT], ...spine.toReversed()])

    // Um sulco em sombra corta a face clara (o preenchimento é evenodd).
    const [x, y] = slope[2]
    light += outline([
      [x, y],
      [x + turn * run * 0.06, y + height * 0.34],
      [x - turn * run * 0.02, FOOT],
      [x + turn * run * 0.3, FOOT],
      [x + turn * run * 0.2, y + height * 0.3],
    ])

    if (height > 190) {
      snow += outline([
        apex,
        ...slope.slice(0, 3),
        [x - turn * run * 0.1, y + height * 0.02],
        [x - turn * run * 0.12, y + height * 0.12],
        [x - turn * run * 0.2, y + height * 0.03],
        [apex[0] + turn * run * 0.02, apex[1] + height * 0.3],
        [apex[0] - turn * run * 0.03, apex[1] + height * 0.17],
      ])
    }
  }

  const ridge = [skyline[0], ...slopes.flat()]
  return { ridge: outline([[WORLD.left, FOOT], ...ridge, [WORLD.right, FOOT]]), light, snow }
}

export const range = buildRange()

/* ---- Colinas: a de trás sobe até a torre e passa por cima da cabeça do arqueiro ---- */

export const farHill =
  'M-500,700V548C-380,530 -240,556 -80,548C60,538 180,560 330,566C470,572 600,574 700,564C790,555 850,536 930,523C1010,511 1110,503 1200,500C1262,498 1310,498 1352,506C1420,520 1500,556 1620,554C1780,552 1900,540 2100,552V700Z'

export const nearHill =
  'M-500,700V612C-300,624 -120,606 60,616C260,628 420,640 620,634C800,630 960,646 1130,636C1300,626 1420,610 1600,616C1780,622 1940,610 2100,618V700Z'

/* ---- Pinheiros ---- */

/** Pinheiro de galhos irregulares e ponta fina; a base fica em (0, 0). */
function pine(height: number, half: number, random: Random): string {
  const tiers = Math.round(height / 11)
  const side = (direction: 1 | -1) => {
    const points: Point[] = []
    for (let tier = 1; tier <= tiers; tier += 1) {
      const at = tier / tiers
      const y = -height * (1 - at * 0.93)
      const reach = direction * half * (0.1 + 0.9 * at) * (0.68 + random() * 0.44)
      points.push([reach, y + random() * 4])
      points.push([reach * (0.36 + random() * 0.2), y - 1.5 - random() * 2])
    }
    return [...points, [direction * 2.2, -height * 0.05], [direction * 2.6, 6]] as Point[]
  }
  const [left, right] = [side(-1), side(1)]
  return outline([[0, -height - 6], ...right, ...left.toReversed()])
}

const pineSeed = seeded(23)

export const pines = [
  [150, 27],
  [176, 31],
  [128, 24],
  [162, 25],
  [112, 23],
].map(([height, half]) => pine(height, half, pineSeed))

export interface Tree {
  x: number
  y: number
  scale: number
  /** Índice em `pines`. */
  model: number
}

interface Woods {
  from: number
  to: number
  base: number
  scale: number
  gap: number
  seed: number
}

/** Mata em grupos: algumas árvores juntas, uma clareira, mais um grupo. */
function woods({ from, to, base, scale, gap, seed }: Woods): Tree[] {
  const random = seeded(seed)
  const row: Tree[] = []
  let x = from
  while (x < to) {
    const group = 1 + Math.floor(random() * 3.4)
    for (let index = 0; index < group && x < to; index += 1) {
      row.push({
        x: round(x),
        y: round(base + random() * 9),
        scale: round(scale * (0.72 + random() * 0.5)),
        model: Math.floor(random() * pines.length),
      })
      x += gap * (0.45 + random() * 0.4)
    }
    x += gap * (0.5 + random() * 1.5)
  }
  return row
}

export const farTrees = [
  { from: WORLD.left, to: 330, base: 566, scale: 0.62, gap: 25, seed: 5 },
  { from: 420, to: 520, base: 566, scale: 0.44, gap: 24, seed: 8 },
  { from: 676, to: 830, base: 566, scale: 0.52, gap: 25, seed: 14 },
  { from: 1096, to: 1176, base: 514, scale: 0.42, gap: 24, seed: 33 },
  { from: 1336, to: 1500, base: 556, scale: 0.56, gap: 25, seed: 12 },
  { from: 1500, to: WORLD.right, base: 566, scale: 0.66, gap: 25, seed: 9 },
].flatMap(woods)

export const nearTrees = [
  { from: WORLD.left, to: 60, base: 642, scale: 1.4, gap: 52, seed: 3 },
  { from: 70, to: 216, base: 646, scale: 1.32, gap: 66, seed: 4 },
  { from: 1444, to: 1560, base: 642, scale: 1.05, gap: 54, seed: 41 },
  { from: 1560, to: WORLD.right, base: 642, scale: 1.4, gap: 52, seed: 6 },
].flatMap(woods)

/** Pinheiro que fica na frente do segundo esconderijo. */
export const coverTrees = nearTrees.filter(({ x }) => x > 180 && x < 300)

/* ---- Muro caído, à direita da torre: o terceiro esconderijo ---- */

export const ruin = {
  wall: 'M1277,706L1279,648L1282,622L1290,605L1302,600L1307,608L1319,606L1322,618L1335,616L1339,627L1354,625L1358,637L1372,635L1377,647L1393,646L1399,658L1411,660L1415,674L1424,678L1428,706',
  courses:
    'M1284,624C1298,622 1312,625 1338,625M1280,642C1310,639 1340,644 1375,643M1279,660C1320,657 1360,662 1400,660M1278,678C1320,675 1370,680 1424,679M1300,606V623M1318,608V624M1291,624V641M1310,624V641M1330,625V642M1351,627V642M1301,642V659M1322,641V659M1343,643V660M1366,642V660M1388,648V660M1292,660V677M1314,659V677M1336,660V678M1358,661V678M1380,661V679M1402,661V679',
}

/* ---- Capim ---- */

/** Folha que afina e se curva para o lado do vento. */
function blade(x: number, base: number, height: number, lean: number, width: number): string {
  const [h, l] = [Math.round(height), Math.round(lean)]
  const bend = Math.round(lean * 0.25)
  const neck = Math.round(height * 0.58)
  const back = `${round(bend - l + width * 1.1)},${h - neck} ${round(width - l)},${h}`
  return `M${round(x)},${base}q${bend},${-neck} ${l},${-h}q${back}z`
}

interface Meadow {
  from: number
  to: number
  base: number
  height: number
  gap: number
  seed: number
  /** Altura relativa ao longo do trecho; sem ela, o capim ondula ao acaso. */
  profile?: number[]
}

/** Capim contínuo, sempre de alturas desiguais, para não parecer uma cerca. */
function meadow({ from, to, base, height, gap, seed, profile }: Meadow): string {
  const random = seeded(seed)
  const waves = profile ?? Array.from({ length: 9 }, () => 0.55 + random() * 0.6)
  let blades = ''
  for (let x = from; x < to; x += gap * (0.5 + random())) {
    const at = ((x - from) / (to - from)) * (waves.length - 1)
    const index = Math.min(Math.floor(at), waves.length - 2)
    const wave = waves[index] + (waves[index + 1] - waves[index]) * (at - index)
    const tall = height * wave * (0.55 + random() * 0.75)
    blades += blade(x, base, tall, (random() - 0.42) * tall * 0.5, 3 + random() * 3)
  }
  return blades
}

const everywhere = { from: WORLD.left, to: WORLD.right }

export const backGrass = meadow({ ...everywhere, base: 706, height: 104, gap: 9, seed: 17 })
export const frontGrass = meadow({ ...everywhere, base: 706, height: 72, gap: 7, seed: 29 })

/** Moita alta em volta do arqueiro: no escuro, é ela que o esconde. */
export const thicket = meadow({
  from: 836,
  to: 1084,
  base: 706,
  height: 166,
  gap: 3.4,
  seed: 7,
  profile: [0.3, 0.62, 0.92, 1, 1, 0.86, 0.58, 0.34],
})

/* ---- Esconderijos do arqueiro ---- */

export interface Hideout {
  /** Pé do arqueiro no chão. */
  x: number
  y: number
  scale: number
}

/**
 * Na ordem em que ele foge das flechas: no capim alto, atrás do pinheiro e atrás do muro caído. De
 * um para o outro há mais de duas vezes o raio da tocha.
 */
export const hideouts: Hideout[] = [
  { x: 948, y: 686, scale: 0.95 },
  { x: 275, y: 672, scale: 0.85 },
  { x: 1330, y: 676, scale: 0.8 },
]

/* ---- Céu ---- */

export interface Star {
  x: number
  y: number
  r: number
  opacity: number
}

const starSeed = seeded(64)

/** Poucas estrelas, e nenhuma por trás do texto do movimento, que ocupa as duas pontas do céu. */
export const stars: Star[] = Array.from({ length: 90 }, () => ({
  x: round(WORLD.left + starSeed() * (WORLD.right - WORLD.left)),
  y: round(16 + starSeed() * 330),
  r: round(0.6 + starSeed() * starSeed() * 1.1),
  opacity: round(0.25 + starSeed() * 0.6),
})).filter(({ x, y }) => x < 60 || x > 1540 || (x < 750 && (y > 296 || (x > 630 && y > 40))))

/** Nas telas estreitas o texto cobre quase todo o céu: sobram as estrelas logo acima da serra. */
export const lowStars: Star[] = [
  { x: 842, y: 318, r: 0.9, opacity: 0.6 },
  { x: 896, y: 276, r: 1.3, opacity: 0.8 },
  { x: 958, y: 330, r: 0.8, opacity: 0.4 },
  { x: 1016, y: 292, r: 0.9, opacity: 0.7 },
  { x: 1062, y: 352, r: 1, opacity: 0.5 },
  { x: 1198, y: 338, r: 0.9, opacity: 0.7 },
  { x: 1244, y: 268, r: 1.2, opacity: 0.8 },
  { x: 1322, y: 312, r: 0.9, opacity: 0.5 },
  { x: 1352, y: 262, r: 0.8, opacity: 0.6 },
]

/**
 * Estrelas do alto do céu, na faixa acima do texto. As posições são em % da faixa, para valer em
 * qualquer largura; no celular bastam as cinco primeiras.
 */
export const highStars: Star[] = [
  { x: 11, y: 46, r: 0.9, opacity: 0.5 },
  { x: 33, y: 22, r: 0.7, opacity: 0.4 },
  { x: 58, y: 62, r: 1.1, opacity: 0.7 },
  { x: 77, y: 30, r: 0.8, opacity: 0.5 },
  { x: 93, y: 70, r: 0.9, opacity: 0.6 },
  { x: 5, y: 80, r: 0.7, opacity: 0.4 },
  { x: 19, y: 86, r: 0.8, opacity: 0.5 },
  { x: 27, y: 56, r: 1.2, opacity: 0.8 },
  { x: 44, y: 76, r: 0.7, opacity: 0.4 },
  { x: 51, y: 30, r: 0.8, opacity: 0.5 },
  { x: 68, y: 84, r: 0.7, opacity: 0.4 },
  { x: 85, y: 54, r: 1.2, opacity: 0.8 },
  { x: 97, y: 24, r: 0.7, opacity: 0.4 },
]
