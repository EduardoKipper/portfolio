import { NextPage } from '../components/NextPage'
import { useContent } from '../i18n/LocaleContext'
import { Hero } from '../sections/Hero'
import { Highlights } from '../sections/Highlights'
import { StoryTeaser } from '../sections/story/StoryTeaser'
import { useJourney } from '../sections/useJourney'
import '../sections/journey.css'

/** Capa, resultados e convite são uma cena só, percorrida pela rolagem (useJourney). */
export function HomePage() {
  const { items } = useContent().home.highlights
  const { ref, active, goTo } = useJourney(items.length)

  return (
    <>
      <div ref={ref} className="journey">
        <Hero />
        <Highlights active={active} onReach={goTo} />
        <StoryTeaser />
        {/* Contorno da folha da capa enquanto ela cai, e a última caixa, que cai da esteira na moita. */}
        <svg className="journey__sheet" aria-hidden="true" focusable="false">
          <path />
          <path />
        </svg>
        <svg
          className="journey__box pencil"
          viewBox="-50 -76 100 100"
          aria-hidden="true"
          focusable="false"
        >
          <use href="#line-parcel" />
        </svg>
      </div>
      <NextPage page="projetos" />
    </>
  )
}
