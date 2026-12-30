import type { ComponentType } from 'react'
import { Link } from 'react-router'
import { PageLink } from '../../components/PageLink'
import { PencilIcon } from '../../components/PencilIcon'
import type { LocaleContent } from '../../i18n/content'
import { useContent, useLocale } from '../../i18n/LocaleContext'
import { projectPath } from '../../i18n/locales'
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

/** Inclinação da letra no movimento mais rápido, em graus. */
const FASTEST = 18

/** Inclinação das letras do andamento: a peça acelera e a mão se deita sobre o papel. */
function tempoSlant(index: number, count: number): number {
  return count > 1 ? Math.round((FASTEST * index) / (count - 1)) : 0
}

/** Andamento como numa partitura: a palavra grande e, depois da vírgula, o comentário. */
function Tempo({ text, slant = 0 }: { text: string; slant?: number }) {
  const end = text.indexOf(',') + 1 || text.length
  const comment = text.slice(end).trim()
  return (
    <p className="movement__tempo">
      <span
        className="movement__pace"
        style={slant ? { transform: `skewX(${-slant}deg)` } : undefined}
      >
        {text.slice(0, end)}
      </span>
      {comment && <> {comment}</>}
    </p>
  )
}

interface MovementTextProps {
  movement: Movement
  slant: number
}

function MovementText({ movement, slant }: MovementTextProps) {
  return (
    <div className="movement">
      <div className="movement__layout">
        <Tempo text={movement.tempo} slant={slant} />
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
  // O título divide a folha com o primeiro movimento.
  const header = (
    <header className="container story__header">
      <h2 id="alem-titulo" className="story__title">
        {beyond.title}
      </h2>
      {beyond.intro && <p className="lead muted">{beyond.intro}</p>}
    </header>
  )

  return (
    <section id="alem" className="story" aria-labelledby="alem-titulo">
      {items.map((movement, index) => {
        const Scene = scenes[movement.topic]
        return (
          <div key={movement.topic} className="sheet">
            {index === 0 && header}
            <Scene caption={movement.caption}>
              <MovementText movement={movement} slant={tempoSlant(index, items.length)} />
            </Scene>
          </div>
        )
      })}

      <div className="sheet">
        <div className="container story__coda">
          <div className="movement">
            <div className="movement__layout">
              <Tempo text={coda.tempo} />
              <div className="movement__body">
                <p className="story__moral">{coda.text}</p>
                <div className="story__links">
                  <Link
                    to={projectPath(locale, coda.projectLink.projectSlug)}
                    className="button button--solid button--large"
                  >
                    {coda.projectLink.label}
                    <PencilIcon name="arrow-right" />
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
      </div>
    </section>
  )
}
