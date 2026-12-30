/*
 * Desenha as peças de interface a lápis (molduras, réguas, hachuras, anéis) com o mesmo motor da
 * cidade (src/sections/story/pencil.ts) e grava cada uma em src/styles/pencil/*.svg.
 * Rodar só quando o desenho mudar: node scripts/pencil-kit.mjs
 */
import { writeFile } from 'node:fs/promises'
import { createServer } from 'vite'

const out = 'src/styles/pencil'
const GRAPHITE = '#262426'
const ORANGE = '#ff5a00'
const PAPER = '#fff'

const vite = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  logLevel: 'error',
  optimizeDeps: { noDiscovery: true },
})
const { sketch } = await vite.ssrLoadModule('/src/sections/story/pencil.ts')
const { randomFrom } = await vite.ssrLoadModule('/src/sections/story/cityGeometry.ts')

const save = (name, box, body, extra = '') =>
  writeFile(
    `${out}/${name}.svg`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box}"${extra}>${body}</svg>\n`,
  )
const paths = (marks, color, opacity = 1) =>
  `<path fill="${color}"${opacity < 1 ? ` opacity="${opacity}"` : ''} d="${marks.map(({ d }) => d).join('')}"/>`
/** border-image só fatia direito um desenho com medida própria. */
const FRAME = ' width="160" height="160"'
/** Ocupa a largura toda: a linha estica no comprimento e mantém a espessura do arquivo. */
const STRETCH = ' preserveAspectRatio="none"'

/*
 * Moldura para border-image: quatro linhas que passam do encontro ou param antes dele. As fatias
 * de 40 guardam as quinas; o meio estica.
 */
function frame(seed, weight = 1) {
  const random = randomFrom(seed)
  const past = () => (random() < 0.3 ? -4 - random() * 5 : 3 + random() * 9)
  const drift = () => (random() - 0.5) * 3
  const [a, b] = [14, 146]
  return sketch(
    seed,
    (pencil) => {
      const line = (from, to) => pencil.line([from, to], { loose: false, weight })
      line([a - past(), a + drift()], [b + past(), a + drift()])
      line([b + drift(), a - past()], [b + drift(), b + past()])
      line([b + past(), b + drift()], [a - past(), b + drift()])
      line([a + drift(), b + past()], [a + drift(), a - past()])
    },
    2.6,
  )
}

/** Régua à mão: uma linha comprida; `pause` levanta o lápis uma vez no meio do caminho. */
function rule(seed, width, height, weight = 1, pause = true) {
  const random = randomFrom(seed)
  const middle = height / 2
  const dots = [0, 0.18, 0.37, 0.58, 0.8, 1].map((part) => [
    2 + part * (width - 4),
    middle + (random() - 0.5) * height * 0.26,
  ])
  const cut = 2 + Math.floor(random() * 3)
  return sketch(
    seed,
    (pencil) => {
      if (!pause) return void pencil.line(dots, { loose: false, weight })
      pencil.line(dots.slice(0, cut + 1), { loose: false, weight })
      const [x, y] = dots[cut]
      pencil.line([[x + 5, y + 0.5], ...dots.slice(cut + 1)], { loose: false, weight })
    },
    2.4,
  )
}
const upright = (d) => `<g transform="matrix(0 1 1 0 0 0)">${d}</g>`

/*
 * Hachura em ladrilho: riscos a 45 graus que dão a volta no quadrado, então as bordas se encaixam.
 * `gap` é a distância entre riscos na horizontal.
 */
function hatchTile(seed, { size = 160, gap = 8, width = 1.2, color, opacity = 1, wash = '' }) {
  const random = randomFrom(seed)
  const lines = Math.round(size / gap)
  let d = ''
  for (let index = 0; index < lines; index += 1) {
    const k = (index + 0.5 + (random() - 0.5) * 0.5) * (size / lines)
    let at = random() * size
    const end = at + size
    while (at < end - 10) {
      const long = Math.min(40 + random() * 130, end - at - 3 - random() * 6)
      if (long < 8) break
      const [w0, w1] = [width * (0.75 + random() * 0.5), width * (0.75 + random() * 0.5)]
      const slip = (random() - 0.5) * 1.6
      // O risco desce da direita para a esquerda: x + y constante.
      const [x0, y0] = [k - at, at]
      const [x1, y1] = [k - at - long + slip, at + long + slip]
      for (let col = -1; col <= 3; col += 1)
        for (let row = -3; row <= 0; row += 1) {
          const [dx, dy] = [col * size, row * size]
          const inside =
            Math.max(x0, x1) + dx > -2 &&
            Math.min(x0, x1) + dx < size + 2 &&
            Math.max(y0, y1) + dy > -2 &&
            Math.min(y0, y1) + dy < size + 2
          if (!inside) continue
          const n = (value) => String(Math.round(value * 10) / 10).replace(/^(-?)0\./, '$1.')
          const s = 0.7071
          d += `M${n(x0 + dx - w0 * s)} ${n(y0 + dy - w0 * s)}L${n(x1 + dx - w1 * s)} ${n(y1 + dy - w1 * s)}L${n(x1 + dx + w1 * s)} ${n(y1 + dy + w1 * s)}L${n(x0 + dx + w0 * s)} ${n(y0 + dy + w0 * s)}z`
        }
      at += long + 3 + random() * 6
    }
  }
  const base = wash ? `<path fill="${wash}" d="M0 0h${size}v${size}H0z"/>` : ''
  return `${base}<path fill="${color}"${opacity < 1 ? ` opacity="${opacity}"` : ''} d="${d}"/>`
}

/** Volta dada à mão: passa um pouco do ponto onde começou. */
function ring(seed) {
  const random = randomFrom(seed)
  const start = -2.2
  const dots = Array.from({ length: 13 }, (_, index) => {
    const angle = start + (index / 12) * (Math.PI * 2 + 0.35)
    const radius = 25 + (random() - 0.5) * 2.4 + index * 0.16
    return [32 + Math.cos(angle) * radius, 32 + Math.sin(angle) * radius * 0.96]
  })
  return sketch(seed, (pencil) => pencil.line(dots, { loose: false }), 2.6)
}

/** Rabisco de vai e vem que pinta um quadradinho: marcador de lista. */
function scribble(seed) {
  const random = randomFrom(seed)
  const dots = Array.from({ length: 9 }, (_, index) => [
    3 + index * 1.7 + (random() - 0.5),
    index % 2 ? 17 - random() * 2 : 3 + random() * 2,
  ])
  return sketch(seed, (pencil) => pencil.line(dots, { loose: false, weight: 1.15 }), 2.2)
}

const tile = (name, seed, options) =>
  save(
    name,
    `${options.size ?? 160} ${options.size ?? 160}`,
    hatchTile(seed, options),
    ` width="${options.size ?? 160}" height="${options.size ?? 160}"`,
  )

await Promise.all([
  ...[11, 12, 13].map((seed, index) =>
    save(`frame-${index + 1}`, '160 160', paths(frame(seed), GRAPHITE, 0.72), FRAME),
  ),
  save('frame-strong', '160 160', paths(frame(21, 1.5), GRAPHITE, 0.9), FRAME),
  save('frame-orange', '160 160', paths(frame(22, 1.4), ORANGE), FRAME),
  save('frame-light', '160 160', paths(frame(23), PAPER, 0.72), FRAME),
  ...[31, 32, 33].map((seed, index) =>
    save(`rule-${index + 1}`, '1200 6', paths(rule(seed, 1200, 6), GRAPHITE, 0.62), STRETCH),
  ),
  save('rule-strong', '1200 8', paths(rule(41, 1200, 8, 1.5), GRAPHITE, 0.85), STRETCH),
  save('rule-light', '1200 6', paths(rule(42, 1200, 6), PAPER, 0.6), STRETCH),
  save('rule-orange', '240 10', paths(rule(43, 240, 10, 1.7, false), ORANGE), STRETCH),
  save('rule-upright', '6 600', upright(paths(rule(44, 600, 6), GRAPHITE, 0.62)), STRETCH),
  save('ring', '64 64', paths(ring(51), GRAPHITE, 0.8)),
  save('ring-orange', '64 64', paths(ring(52), ORANGE)),
  save('scribble', '20 20', paths(scribble(61), ORANGE)),
  tile('hatch', 71, { gap: 8, width: 0.62, color: GRAPHITE, opacity: 0.42 }),
  tile('hatch-soft', 72, { gap: 10, width: 0.55, color: GRAPHITE, opacity: 0.2 }),
  tile('hatch-strong', 73, { gap: 5.5, width: 0.85, color: GRAPHITE, opacity: 0.62 }),
  // Pinturas que ficam atrás de texto: risco e fundo quase do mesmo tom, para não disputar com a letra.
  tile('hatch-dark', 74, { gap: 5, width: 1.1, color: GRAPHITE, opacity: 0.8, wash: '#363437' }),
  tile('hatch-orange', 75, { gap: 5, width: 1.3, color: '#ff7f38', wash: '#ff8f50' }),
  tile('hatch-orange-strong', 76, { gap: 5, width: 1.4, color: '#ff6a17', wash: '#ff7a2e' }),
  tile('hatch-orange-soft', 77, { gap: 7, width: 1, color: '#ffd9c2', wash: '#ffebdf' }),
  tile('hatch-light', 78, { gap: 8, width: 0.6, color: PAPER, opacity: 0.12 }),
])
await vite.close()
