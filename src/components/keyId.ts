import { useId } from 'react'

/** Prefixo dos ids das peças: único por teclado e válido em url(#…). */
export const useKeyId = () => `k${useId().replace(/\W/g, '')}`
