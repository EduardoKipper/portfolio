import { useRef } from 'react'
import { FaArrowRight } from 'react-icons/fa6'
import { PageLink } from '../../components/PageLink'
import { useContent } from '../../i18n/LocaleContext'
import { iconProps } from '../../lib/iconProps'
import { useEntrance } from './useEntrance'
import './StoryTeaser.css'

/** Convite da página inicial para a história. Os olhos no escuro são do arqueiro da NightScene. */
export function StoryTeaser() {
  const { teaser } = useContent().home.beyond
  const ref = useRef<HTMLElement>(null)
  const entrance = useEntrance(ref, 0.6)

  return (
    <section
      ref={ref}
      className="panel scene-dark teaser"
      aria-labelledby="convite-titulo"
      data-entrance={entrance}
    >
      <div className="container teaser__layout">
        <h2 id="convite-titulo" className="teaser__text">
          {teaser.text}
        </h2>
        <PageLink anchor="alem" className="teaser__link">
          {teaser.link}
          <FaArrowRight {...iconProps} />
        </PageLink>
      </div>
      <svg className="teaser__eyes" viewBox="0 0 84 24" aria-hidden="true" focusable="false">
        <path d="M3 9c7-8 19-7 25 5-8 7-21 6-25-5z" />
        <path d="M81 9c-7-8-19-7-25 5 8 7 21 6 25-5z" />
      </svg>
    </section>
  )
}
