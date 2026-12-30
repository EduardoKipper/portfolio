import { useRef } from 'react'
import { PageLink } from '../../components/PageLink'
import { PaperCut } from '../../components/PaperCut'
import { PencilIcon } from '../../components/PencilIcon'
import { useContent } from '../../i18n/LocaleContext'
import { Bush, Marks } from './Bush'
import { bow, eyes } from './bushShapes'
import { useEntrance } from './useEntrance'
import './StoryTeaser.css'

/** Convite da página inicial para a história. Os olhos na moita são do arqueiro da NightScene. */
export function StoryTeaser() {
  const { teaser } = useContent().home.beyond
  const ref = useRef<HTMLElement>(null)
  const entrance = useEntrance(ref, 0.6)

  return (
    <section ref={ref} className="teaser" aria-labelledby="convite-titulo" data-entrance={entrance}>
      <div className="container teaser__layout">
        <h2 id="convite-titulo" className="teaser__text">
          {teaser.text}
        </h2>
        <PageLink anchor="alem" className="teaser__link">
          {teaser.link}
          <PencilIcon name="arrow-right" />
        </PageLink>
        <PaperCut cut="peak" className="teaser__paper" />
        <Bush className="teaser__bush" behind={<Marks of={bow} />}>
          <g className="teaser__eyes" fillRule="evenodd">
            {eyes.map((d) => (
              <path key={d} className="teaser__eye" d={d} />
            ))}
          </g>
        </Bush>
      </div>
    </section>
  )
}
