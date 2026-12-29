/** Quem usa mouse e não pediu contraste alto. É a mesma condição do cursor em tokens.css. */
const ARROW =
  '(hover: hover) and (pointer: fine) and (not (prefers-contrast: more)) and (not (forced-colors: active))'

export const usesArrow = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(ARROW).matches
