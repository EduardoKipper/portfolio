import { useEffect, useState, type RefObject } from 'react'

/**
 * Estado de uma cena que toca uma única vez, quando entra na tela:
 * - `undefined`: pronta e parada. É o que vale sem JavaScript, com movimento reduzido e nos testes;
 * - `waiting`: fora da tela, à espera;
 * - `playing`: já entrou. A cena continua neste estado depois que a animação termina.
 */
export type Entrance = 'waiting' | 'playing' | undefined

/* O observador avisa a cada décimo do elemento que aparece ou some. */
const steps = Array.from({ length: 11 }, (_, step) => step / 10)

/**
 * `threshold` é a parte do elemento que precisa aparecer ou, se ele for mais alto que a janela, a
 * parte da janela que ele precisa ocupar. Sem isso, um painel alto num celular nunca começaria.
 */
export function useEntrance(ref: RefObject<Element | null>, threshold = 0.4): Entrance {
  const [entrance, setEntrance] = useState<Entrance>(undefined)

  useEffect(() => {
    const element = ref.current
    if (!element || typeof IntersectionObserver === 'undefined') return
    if (!window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return

    const observer = new IntersectionObserver(
      (entries) => {
        // Numa rolagem rápida chegam vários avisos de uma vez, e só o último vale agora.
        const { isIntersecting, intersectionRect, boundingClientRect, rootBounds } =
          entries[entries.length - 1]
        const reference = Math.min(
          boundingClientRect.height,
          rootBounds?.height ?? window.innerHeight,
        )
        const entered = isIntersecting && intersectionRect.height >= reference * threshold
        if (entered) observer.disconnect()
        setEntrance(entered ? 'playing' : 'waiting')
      },
      { threshold: steps },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, threshold])

  return entrance
}
