import { NextPage } from '../components/NextPage'
import { Projects } from '../sections/Projects'
import { useSheets } from '../sections/useSheets'

/** Duas folhas: os projetos em destaque e os outros. */
export function ProjectsPage() {
  const ref = useSheets()

  return (
    <>
      <div ref={ref} className="sheets">
        <Projects titleAs="h1" />
      </div>
      <NextPage page="sobre" />
    </>
  )
}
