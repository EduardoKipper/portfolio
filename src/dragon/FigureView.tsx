import { memo } from 'react'
import { Marks } from '../sections/story/Bush'
import type { Figure, Part, Turn } from './types'
import './figure.css'

function PartView({ part, turns }: { part: Part; turns: Record<string, Turn> }) {
  const { turn = 0, move = [0, 0], scale = [1, 1], show = !part.hidden } = turns[part.name] ?? {}
  const nested = (list?: Part[]) =>
    list?.map((child) => <PartView key={child.name} part={child} turns={turns} />)
  return (
    <g
      className="figure__part"
      data-part={part.name}
      style={{
        transformOrigin: `${part.pivot[0]}px ${part.pivot[1]}px`,
        transform: `translate(${move[0]}px, ${move[1]}px) rotate(${turn}deg) scale(${scale[0]}, ${scale[1]})`,
        display: show ? undefined : 'none',
      }}
    >
      {nested(part.behind)}
      <Marks of={part.marks} />
      {nested(part.parts)}
    </g>
  )
}

interface FigureViewProps<Pose extends string> {
  figure: Figure<Pose>
  pose: Pose
}

/** Uma figura articulada na pose pedida; a passagem de uma pose para outra é em figure.css. */
export const FigureView = memo(function FigureView<Pose extends string>({
  figure,
  pose,
}: FigureViewProps<Pose>) {
  return figure.parts.map((part) => (
    <PartView key={part.name} part={part} turns={figure.poses[pose]} />
  ))
}) as <Pose extends string>(props: FigureViewProps<Pose>) => React.ReactNode
