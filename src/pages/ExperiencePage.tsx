import { NextPage } from '../components/NextPage'
import { Education } from '../sections/Education'
import { Experience } from '../sections/Experience'
import { Skills } from '../sections/Skills'
import { useSheets } from '../sections/useSheets'

/** Uma folha por cargo, uma para as habilidades e uma para a formação. */
export function ExperiencePage() {
  const ref = useSheets()

  return (
    <>
      <div ref={ref} className="sheets">
        <Experience titleAs="h1" />
        <div className="sheet">
          <Skills />
        </div>
        <div className="sheet">
          <Education />
        </div>
      </div>
      <NextPage page="contato" />
    </>
  )
}
