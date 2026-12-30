import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { useContent } from '../../i18n/LocaleContext'
import type { SceneProps } from './SceneProps'
import { Circuit, Pieces } from './trackDrawing'
import { createRace, type Action, type Race } from './trackDriver'
import { useEntrance } from './useEntrance'
import './TrackScene.css'

/**
 * Circuito visto de cima, a lápis: a pista dá a volta em torno do texto e o carro, uma volta nela.
 * Segredo: uma flechada no carro estoura o pneu, e ele sai derrapando da pista; outra o traz de volta.
 */
export function TrackScene({ caption, children }: SceneProps) {
  const { lap, crash } = useContent().home.beyond
  const stageRef = useRef<HTMLDivElement>(null)
  const targetRef = useRef<HTMLDivElement>(null)
  const race = useRef<Race>(null)
  const [action, setAction] = useState<Action>('lap')
  const entrance = useEntrance(stageRef, 0.85)

  useEffect(() => {
    if (!stageRef.current || !targetRef.current) return
    race.current = createRace(stageRef.current, targetRef.current, setAction)
    return () => race.current?.stop()
  }, [])

  useEffect(() => {
    if (entrance === 'playing') race.current?.race()
  }, [entrance])

  /** O carro corre e a flecha é pequena: perto dele, ou de onde ele passou há pouco, já é acerto. */
  function shootNear({ target, clientX, clientY }: MouseEvent) {
    if (action !== 'shoot' || (target as Element).closest('button')) return
    if (race.current?.isNear(clientX, clientY)) race.current.act()
  }

  const isOff = action === 'recover'
  const line = isOff ? crash.message : caption

  return (
    <div className="track">
      <div className="track__infield">
        <div className="track__text">{children}</div>

        <div
          className="track__caption"
          aria-live="polite"
          data-other={isOff ? caption : crash.message}
        >
          {line && (
            <p key={isOff ? 'off' : 'on'} className="meta" data-news={isOff || undefined}>
              {line}
            </p>
          )}
        </div>
        <div className="track__controls">
          <button
            type="button"
            className="button button--secondary"
            onClick={() => race.current?.race()}
          >
            {lap}
          </button>
        </div>

        <div ref={stageRef} className="track__stage" onClick={shootNear}>
          <Pieces />
          <Circuit name="compact" />
          <Circuit name="tall" />
          <Circuit name="wide" />
          {/* Do tamanho do circuito, para andar em % dele; o alvo fica no canto e segue o carro. */}
          <div ref={targetRef} className="track__sight">
            <button
              type="button"
              className="track__target"
              aria-label={{ lap, shoot: crash.shoot, recover: crash.recover }[action]}
              onClick={() => race.current?.act()}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
