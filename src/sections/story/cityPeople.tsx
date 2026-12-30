import type { Outfit, Pose } from './cityPoses'

/*
 * Gente e roupa da cidade, em pixels do desenho. As figuras têm a origem nos pés; as peças do varal,
 * no ponto em que são presas na corda.
 */

interface PersonProps {
  pose: Pose
  outfit: Outfit
  /** Tom de pele e cabelo, de 0 a 2. */
  look: number
  shorts?: boolean
}

/** Bonequinho de maquete: cabeça grande, corpo arredondado, luz da direita. */
export function Person({ pose, outfit, look, shorts }: PersonProps) {
  return (
    <g className={`person person--${outfit} person--look-${look % 3}`}>
      <ellipse className="person__shadow" cx="-3.4" cy="-.2" rx="5.4" ry="1.9" />
      <path className={shorts ? 'person__skin' : 'person__trousers'} d={pose.legs} />
      <path className="person__skin" d={pose.arms} />
      {shorts && <path className="person__shorts" d="M-2.9-8.4H2.9L3.2-4.9H.4L0-6L-.4-4.9H-3.2Z" />}
      <path
        className="person__shirt"
        d="M-3.2-7.4V-11.4Q-3.2-13.8 0-13.8Q3.2-13.8 3.2-11.4V-7.4Z"
      />
      <path className="person__light" d="M.6-7.4V-13.8Q3.2-13.6 3.2-11.4V-7.4Z" />
      <circle className="person__head" cy="-16.6" r="2.7" />
      <path
        className="person__hair"
        d="M-2.9-16.2A2.9 2.9 0 0 1 2.9-16.9Q.8-17.4-.4-18Q-1.4-16.8-2.9-16.2Z"
      />
    </g>
  )
}

/** Peças do varal: lugar na corda (em unidades do chão), contorno, dobra em sombra e cor. */
const garments = [
  {
    at: 0.2,
    tone: 'cream',
    shape:
      'M-3.6 0Q0 2.4 3.6 0L8.2 2.6L6.6 6.6L4.6 5.7V14.6Q0 15.6-4.6 14.6V5.7L-6.6 6.6L-8.2 2.6Z',
    fold: 'M-4.6 5.7L-3 6.4L-2.6 14.9L-4.6 14.6ZM1.5 8L2.4 15L1 15.1Z',
  },
  {
    at: 0.5,
    tone: 'navy',
    shape: 'M-4.2 0H4.2L5 16.5H1.2L0 6L-1.2 16.5H-5Z',
    fold: 'M-4.2 0H-2.6L-3.2 16.5H-5ZM0 6L.4 2L1.8 16.5H1.2Z',
  },
  {
    at: 0.8,
    tone: 'clay',
    shape: 'M-2.8 0L-1.8 2Q0 3.2 1.8 2L2.8 0L3.2 6L6.4 16Q3 17.4 0 16.4Q-3 17.4-6.4 16L-3.2 6Z',
    fold: 'M-3.2 6L-1.6 6L-3.2 16.8L-6.4 16ZM.8 7L2.6 16.8L.6 16.5Z',
  },
  {
    at: 1.12,
    tone: 'teal',
    shape: 'M-5.2 0Q0 1 5.2 0V13.5Q0 14.5-5.2 13.5Z',
    fold: 'M-5.2 0L-3.6 .3V13.8L-5.2 13.5ZM-5.2 10.2Q0 11.2 5.2 10.2V11.8Q0 12.8-5.2 11.8Z',
  },
]

/** Roupa pendurada numa corda de `length` unidades, no plano da corda: x corre por ela. */
export function Clothes({ length, unit }: { length: number; unit: number }) {
  const end = length * unit
  return (
    <>
      <path className="laundry__rope" d={`M0 0Q${end / 2} 5 ${end} 0`} />
      {garments.map(({ at, tone, shape, fold }) => {
        const part = at / length
        const sag = Math.round(100 * part * (1 - part)) / 10
        return (
          <g
            key={at}
            className={`laundry__piece laundry__piece--${tone}`}
            transform={`translate(${Math.round(at * unit)} ${sag})`}
          >
            <path d={shape} />
            <path className="laundry__fold" d={fold} />
            <path className="laundry__peg" d="M-3-1.2V1.4M3-1.2V1.4" />
          </g>
        )
      })}
    </>
  )
}
