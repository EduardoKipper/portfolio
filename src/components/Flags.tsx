import { sketch, type Dot, type Mark } from '../sections/story/pencil'
import '../sections/story/pencil.css'

// Bandeiras em grafite, desenhadas no dobro do tamanho em que aparecem. São decorativas:
// o nome do idioma vem do conteúdo, no rótulo do switch.

const [WIDTH, HEIGHT] = [56, 40]

const facets = (x: number, y: number, radius: number, sides: number): Dot[] =>
  Array.from({ length: sides }, (_, index) => {
    const angle = 0.3 + (index / sides) * Math.PI * 2
    return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]
  })

const FIELD: Dot[] = [
  [0, 0],
  [WIDTH, 0],
  [WIDTH, HEIGHT],
  [0, HEIGHT],
]

const BRAZIL = sketch(
  7,
  (pencil) => {
    pencil.plane(FIELD, 3, { edge: 1.1 })
    pencil.plane(
      [
        [28, 4.5],
        [51, 20],
        [28, 35.5],
        [5, 20],
      ],
      0,
      { edge: 0.8 },
    )
    pencil.plane(facets(28, 20, 9.4, 9), 4, { angle: 0.6 })
    // A faixa sobe da esquerda e desce à direita, como na bandeira.
    pencil.plane(
      [
        [18, 17.6],
        [28, 17.4],
        [38, 21.6],
        [38, 23.4],
        [28, 19.3],
        [18, 19.5],
      ],
      0,
      { edge: 0 },
    )
  },
  2.4,
)

const STRIPES = [0, 2, 4, 6].map((index) => (index * HEIGHT) / 7)

const USA = sketch(
  11,
  (pencil) => {
    pencil.plane(FIELD, 0, { edge: 0 })
    STRIPES.forEach((y) => {
      const bottom = y + HEIGHT / 7
      pencil.plane(
        [
          [0, y],
          [WIDTH, y],
          [WIDTH, bottom],
          [0, bottom],
        ],
        3,
        { edge: 0 },
      )
    })
    pencil.plane(FIELD, 0)
  },
  2.4,
)

const CANTON = sketch(
  12,
  (pencil) => {
    pencil.plane(
      [
        [0, 0],
        [25, 0],
        [25, 22.9],
        [0, 22.9],
      ],
      4,
    )
    const stars: Dot[] = [
      [5, 5.5],
      [12.5, 5.5],
      [20, 5.5],
      [8.7, 11.5],
      [16.3, 11.5],
      [5, 17.5],
      [12.5, 17.5],
      [20, 17.5],
    ]
    stars.forEach(([x, y]) => pencil.plane(facets(x, y, 1.6, 5), 0, { edge: 0 }))
  },
  2.4,
)

// O contorno vai por cima das listras, sem o fundo branco do plano.
const USA_OUTLINE = USA.filter(({ name }) => name === 'pencil__line')
const USA_MARKS = [...USA.slice(0, -2), ...CANTON, ...USA_OUTLINE]

function Flag({ marks }: { marks: Mark[] }) {
  return (
    <svg className="pencil" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" focusable="false">
      {marks.map((mark, index) => (
        <path key={index} className={mark.name} d={mark.d} />
      ))}
    </svg>
  )
}

export const BrazilFlag = () => <Flag marks={BRAZIL} />
export const UsaFlag = () => <Flag marks={USA_MARKS} />

/** Volta de lápis em torno da bandeira escolhida: passa um pouco do ponto em que começou. */
const LOOP = sketch(
  21,
  (pencil) =>
    pencil.line(
      [
        [70, 10.3],
        [48, 4],
        [20, 5.1],
        [6, 14.9],
        [3.5, 34.3],
        [9, 51.4],
        [27, 58.3],
        [52, 57.7],
        [70, 51.4],
        [76.5, 34.3],
        [73.5, 16],
        [60, 6.3],
        [44, 8.6],
      ],
      { orange: true, loose: false },
    ),
  2.1,
)

export function FlagLoop() {
  return (
    <svg className="pencil" viewBox="0 0 80 64" focusable="false">
      {LOOP.map((mark, index) => (
        <path key={index} className={mark.name} d={mark.d} />
      ))}
    </svg>
  )
}
