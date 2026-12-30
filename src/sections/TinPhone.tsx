import { useId } from 'react'
import { PaperPattern } from '../components/PaperCut'
import type { Mark } from './story/pencil'
import { flat, listeningCan, SHELF, speakingCan, tall } from './tinPhoneDrawing'
import './story/pencil.css'
import './TinPhone.css'

function Marks({ marks }: { marks: Mark[] }) {
  return marks.map(({ name, d }, index) => <path key={index} className={name} d={d} />)
}

interface CordProps {
  id: string
  cord: typeof tall.string
}

/** O barbante se desenha uma vez: a máscara corre pelo mesmo caminho. */
function Cord({ id, cord }: CordProps) {
  return (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="400">
        <path className="tin-phone__guide" d={cord.guide} pathLength={1} />
      </mask>
      <g mask={`url(#${id})`}>
        <Marks marks={cord.marks} />
      </g>
    </>
  )
}

/** Telefone de lata que liga o título aos botões. Decorativo. */
export function TinPhone() {
  const id = useId()
  return (
    <>
      <svg
        className="tin-phone tin-phone--tall pencil"
        viewBox="0 0 512 384"
        aria-hidden="true"
        focusable="false"
      >
        <PaperPattern id={`${id}papel`} tile={340} />
        <polygon points="96,152 262,2 470,58 498,368 74,370" fill={`url(#${id}papel)`} />
        <Marks marks={tall.ground} />
        <g id={`${id}base`}>
          <Marks marks={listeningCan} />
        </g>
        <Cord id={`${id}tall`} cord={tall.string} />
        <g transform={`translate(${SHELF})`}>
          <g id={`${id}boca`}>
            <Marks marks={speakingCan} />
          </g>
        </g>
      </svg>
      <svg
        className="tin-phone tin-phone--flat pencil"
        viewBox="0 0 800 182"
        aria-hidden="true"
        focusable="false"
      >
        <Marks marks={flat.ground} />
        <use href={`#${id}base`} transform="matrix(-1 0 0 1 800 -187)" />
        <Cord id={`${id}flat`} cord={flat.string} />
        <use href={`#${id}boca`} />
      </svg>
    </>
  )
}
