import { Piano } from '../../components/Piano'
import { useContent } from '../../i18n/LocaleContext'
import type { SceneProps } from './SceneProps'
import './PianoScene.css'

/** O painel é o corpo do piano: o teclado, que toca de verdade, encosta na base. */
export function PianoScene({ children }: SceneProps) {
  const { piano } = useContent().home.beyond

  return (
    <div className="panel scene-dark piano-scene">
      <div className="container piano-scene__text">{children}</div>
      <Piano label={piano.label} hint={piano.hint} />
    </div>
  )
}
