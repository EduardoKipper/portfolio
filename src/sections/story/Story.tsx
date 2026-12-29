import type { ComponentType } from 'react'
import { FaArrowRight } from 'react-icons/fa6'
import { Link } from 'react-router'
import { PageLink } from '../../components/PageLink'
import type { LocaleContent } from '../../i18n/content'
import { useContent, useLocale } from '../../i18n/LocaleContext'
import { projectPath } from '../../i18n/locales'
import { iconProps } from '../../lib/iconProps'
import { CityScene } from './CityScene'
import { NightScene } from './NightScene'
import { PianoScene } from './PianoScene'
import type { SceneProps } from './SceneProps'
import { TrackScene } from './TrackScene'
import './Story.css'

type Movement = LocaleContent['home']['beyond']['items'][number]

/** Cada tema tem uma cena, que ocupa a largura da página e recebe o texto do movimento. */
const scenes: Record<Movement['topic'], ComponentType<SceneProps>> = {
  music: PianoScene,
  games: NightScene,
  logic: CityScene,
  racing: TrackScene,
}

const SLOWEST = 125
const FASTEST = 75

/** Largura das letras do andamento: a peça acelera e as palavras se comprimem com ela. */
function tempoWidth(index: number, count: number): string {
  const progress = count > 1 ? index / (count - 1) : 0
  return `${Math.round(SLOWEST - (SLOWEST - FASTEST) * progress)}%`
}

/** Andamento como numa partitura: a palavra grande e, depois da vírgula, o comentário. */
function Tempo({ text, width }: { text: string; width: string }) {
  const end = text.indexOf(',') + 1 || text.length
  const comment = text.slice(end).trim()
  return (
    <p className="movement__tempo">
      <span className="movement__pace" style={{ fontStretch: width }}>
        {text.slice(0, end)}
      </span>
      {comment && <> {comment}</>}
    </p>
  )
}

interface MovementTextProps {
  movement: Movement
  width: string
}

function MovementText({ movement, width }: MovementTextProps) {
  return (
    <div className="movement">
      <div className="movement__layout">
        <Tempo text={movement.tempo} width={width} />
        <div className="movement__body">
          <h3 className="movement__title">{movement.title}</h3>
          <p className="lead">{movement.text}</p>
        </div>
      </div>
    </div>
  )
}

/** Os interesses contados como uma peça de piano: quatro movimentos, cada vez mais rápidos, e a coda. */
export function Story() {
  const locale = useLocale()
  const { beyond } = useContent().home
  const { items, coda } = beyond

  return (
    <section id="alem" className="story" aria-labelledby="alem-titulo">
      <header className="container story__header">
        <h2 id="alem-titulo" className="story__title">
          {beyond.title}
        </h2>
        {beyond.intro && <p className="lead muted">{beyond.intro}</p>}
      </header>

      {items.map((movement, index) => {
        const Scene = scenes[movement.topic]
        return (
          <Scene key={movement.topic} caption={movement.caption}>
            <MovementText movement={movement} width={tempoWidth(index, items.length)} />
          </Scene>
        )
      })}

      <div className="container story__coda">
        <div className="movement">
          <div className="movement__layout">
            <Tempo text={coda.tempo} width={`${SLOWEST}%`} />
            <div className="movement__body">
              <p className="story__moral">{coda.text}</p>
              <div className="story__links">
                <Link
                  to={projectPath(locale, coda.projectLink.projectSlug)}
                  className="button button--solid button--large"
                >
                  {coda.projectLink.label}
                  <FaArrowRight {...iconProps} />
                </Link>
                <PageLink
                  anchor={coda.contactLink.anchor}
                  className="button button--secondary button--large"
                >
                  {coda.contactLink.label}
                </PageLink>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
