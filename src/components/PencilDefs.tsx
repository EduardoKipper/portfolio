/** Riscos de uma volta só, medidos no tamanho de quem é pintado: servem a qualquer viewBox. */
const LINES = [0.09, 0.2, 0.3, 0.41, 0.53, 0.62, 0.74, 0.86, 0.95, 1.07, 1.17, 1.28, 1.4, 1.49]
const STROKES = LINES.concat([1.61, 1.72, 1.83, 1.93])
  .map((sum, index) => {
    const [from, to] = [Math.max(0, sum - 1), Math.min(1, sum)]
    const slip = ((index * 7) % 5) * 0.006
    return `M${(from + slip).toFixed(2)} ${(sum - from).toFixed(2)}L${to.toFixed(2)} ${(sum - to + slip).toFixed(2)}`
  })
  .join('')

const PATTERNS = [
  ['hachura', 'var(--ink)'],
  ['hachura-laranja', 'var(--orange)'],
  ['hachura-papel', 'var(--paper)'],
] as const

/** Hachuras para pintar ícones (.sketch-icon em pencil-kit.css). Uma vez por página. */
export function PencilDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      <defs>
        {PATTERNS.map(([id, color]) => (
          <pattern key={id} id={id} width="1" height="1" patternContentUnits="objectBoundingBox">
            <path d={STROKES} fill="none" stroke={color} strokeWidth="0.035" />
          </pattern>
        ))}
      </defs>
    </svg>
  )
}
