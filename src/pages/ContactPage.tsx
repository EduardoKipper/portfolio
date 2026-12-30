import { Contact } from '../sections/Contact'
import { useSheets } from '../sections/useSheets'

/** Uma folha só: a rolagem vai dela ao rodapé. */
export function ContactPage() {
  const ref = useSheets()

  return (
    <div ref={ref} className="sheets">
      <div className="sheet sheet--first">
        <Contact titleAs="h1" />
      </div>
    </div>
  )
}
