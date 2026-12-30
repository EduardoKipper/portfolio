import { Piano } from '../../components/Piano'
import { useContent } from '../../i18n/LocaleContext'
import type { SceneProps } from './SceneProps'
import './PianoScene.css'

/** Piano desenhado no papel da página, com um teclado que toca de verdade. */
export function PianoScene({ children }: SceneProps) {
  const { piano } = useContent().home.beyond

  return (
    <div className="piano-scene">
      <div className="container piano-scene__text">{children}</div>
      <Piano label={piano.label} hint={piano.hint} />
    </div>
  )
}
