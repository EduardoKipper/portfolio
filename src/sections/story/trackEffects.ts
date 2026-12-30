/* O que voa quando o pneu estoura: rabiscos de fumaça, faíscas e a flecha. Só existe depois da flechada. */
import arrow from '../../cursor/arrow-lit.svg'
import type { Point } from './trackCourse'

const SVG = 'http://www.w3.org/2000/svg'

export function draw(parent: Element, tag: string, attributes: Record<string, string | number>) {
  const shape = document.createElementNS(SVG, tag)
  for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, String(value))
  parent.append(shape)
  return shape
}

const between = (from: number, to: number) => from + Math.random() * (to - from)

/** Mostra a forma enquanto a animação durar. Onde não há animação, ela nem aparece. */
function flash(shape: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
  const animation = shape.animate?.(frames, options)
  if (animation) animation.onfinish = () => shape.remove()
  else shape.remove()
}

/** Rolo de fumaça rabiscado: uma volta de lápis por cima da outra, em retas curtas. */
const scribble = (turns: number, lean: number) => {
  const steps = Math.round(turns * 9)
  return Array.from({ length: steps + 1 }, (_, step) => {
    const angle = lean + (step * 2 * Math.PI) / 9
    const radius = 5 + (16 * step) / steps + 3.5 * Math.sin(step * 1.7 + lean)
    const [x, y] = [radius * Math.cos(angle), 0.8 * radius * Math.sin(angle)]
    return `${step ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
  }).join('')
}
const scribbles = [scribble(2.2, 0), scribble(1.7, 2), scribble(2.6, 4)]

/** Nuvem que nasce debaixo do pneu, cresce, anda um pouco com o carro e se desfaz. */
export function puff(layer: Element, { x, y }: Point, heading: number, dust: boolean) {
  const shape = draw(layer, 'path', {
    class: dust ? 'track__puff track__puff--dust' : 'track__puff',
    d: scribbles[Math.floor(Math.random() * scribbles.length)],
  })
  const turned = heading + between(-0.7, 0.7)
  const drift = between(14, 34)
  const [endX, endY] = [x + drift * Math.cos(turned), y + drift * Math.sin(turned)]
  const strength = between(0.45, 0.9)
  flash(
    shape,
    [
      { opacity: 0, transform: `translate(${x}px, ${y}px) scale(0.45)` },
      { opacity: strength, offset: 0.14 },
      { opacity: 0, transform: `translate(${endX}px, ${endY}px) scale(1.7)` },
    ],
    { duration: between(900, 1500), easing: 'cubic-bezier(0.2, 0.6, 0.4, 1)' },
  )
}

/** Faísca do aro raspando no asfalto. */
export function spark(layer: Element, { x, y }: Point, heading: number) {
  const shape = draw(layer, 'path', {
    class: 'track__spark',
    d: `M0,0h${between(7, 15).toFixed(1)}`,
  })
  const turned = heading + between(-0.9, 0.9)
  const reach = between(40, 130)
  const rotate = `rotate(${turned}rad)`
  flash(
    shape,
    [
      { opacity: 1, transform: `translate(${x}px, ${y}px) ${rotate}` },
      { opacity: 1, offset: 0.55 },
      {
        opacity: 0,
        transform: `translate(${x + reach * Math.cos(turned)}px, ${y + reach * Math.sin(turned)}px) ${rotate} scale(0.4)`,
      },
    ],
    { duration: between(260, 520), easing: 'cubic-bezier(0.1, 0.7, 0.5, 1)' },
  )
}

/** A flecha do cursor, com a ponta em (2, 2) da arte, fincada nesse ponto do carro. */
export function stickArrow(car: Element, { x, y }: Point) {
  return draw(car, 'image', {
    class: 'track__arrow',
    href: arrow,
    width: 32,
    height: 32,
    transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(145) translate(-2 -2)`,
  })
}
