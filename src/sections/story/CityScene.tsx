import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { useContent } from '../../i18n/LocaleContext'
import { CityDrawing } from './cityDrawing'
import { markerSpot } from './cityPlan'
import { createTraffic } from './cityTraffic'
import { VIEW, project } from './cityView'
import type { SceneProps } from './SceneProps'
import { useEntrance } from './useEntrance'
import './CityScene.css'

/** Pé do alfinete, em fração do desenho. */
const [footX, footY] = project(...markerSpot)
const foot = {
  '--foot-x': `${((footX / VIEW.w) * 100).toFixed(2)}%`,
  '--foot-y': `${((footY / VIEW.h) * 100).toFixed(2)}%`,
} as CSSProperties

/** Liga o trânsito ao relógio da tela; sem animação, ele pula direto para o fim. */
function useTraffic(isAnimated: boolean) {
  const [traffic] = useState(createTraffic)
  const shots = useSyncExternalStore(traffic.subscribe, traffic.shots, () => 0)
  const isOpen = useSyncExternalStore(traffic.subscribe, traffic.isOpen, () => false)
  const frame = useRef(0)

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function shoot() {
    traffic.shoot()
    if (!isAnimated) return traffic.finish()
    if (frame.current) return
    let last = performance.now()
    const tick = (now: number) => {
      const isMoving = traffic.advance(Math.min(Math.max(now - last, 0), 50) / 1000)
      last = now
      frame.current = isMoving ? requestAnimationFrame(tick) : 0
    }
    frame.current = requestAnimationFrame(tick)
  }

  return { traffic, shots, isOpen, shoot }
}

/**
 * Cidade a lápis: a fila enche a rodovia, mas nasce na única rua que sai do bairro. Segredo: uma
 * flechada nesse ponto abre a segunda saída, e a fila anda; outra trava tudo de novo.
 */
export function CityScene({ caption, children }: SceneProps) {
  const labels = useContent().home.beyond.traffic
  const scene = useRef<HTMLDivElement>(null)
  // Os carros só andam depois que a folha pousa: as duas animações juntas travavam no celular.
  const entrance = useEntrance(scene, 0.85)
  const { traffic, shots, isOpen, shoot } = useTraffic(entrance !== undefined)
  const isSolved = shots % 2 === 1
  const message = isSolved ? labels.solved : caption

  return (
    <div className="city">
      <div className="container city__text">
        <div className="city__column">{children}</div>
      </div>
      <div
        ref={scene}
        className="city__scene"
        // Depois da primeira flechada, a entrada já passou e não toca de novo.
        data-entrance={shots ? undefined : entrance}
        data-traffic={shots ? (isSolved ? 'free' : 'jammed') : undefined}
        data-exit={isOpen ? 'open' : undefined}
      >
        <div className="city__map" style={foot}>
          <CityDrawing moving={entrance !== undefined} traffic={traffic} />
          <button
            type="button"
            className="city__target"
            aria-label={isSolved ? labels.jamAgain : labels.shoot}
            onClick={shoot}
          />
        </div>
      </div>
      {message && (
        <div className="container city__caption">
          <div
            className="city__message"
            aria-live="polite"
            data-other={isSolved ? caption : labels.solved}
          >
            <p key={shots} className={shots ? 'meta city__news' : 'meta'}>
              {message}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
