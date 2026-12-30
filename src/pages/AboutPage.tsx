import { NextPage } from '../components/NextPage'
import { About } from '../sections/About'
import { Story } from '../sections/story/Story'
import { useSheets } from '../sections/useSheets'

/** Apresentação e história numa pilha de folhas, percorrida pela rolagem (useSheets). */
export function AboutPage() {
  const ref = useSheets()

  return (
    <>
      <div ref={ref} className="sheets">
        <div className="sheet sheet--first">
          <About titleAs="h1" />
        </div>
        <Story />
      </div>
      <NextPage page="experiencia" />
    </>
  )
}
