/* Poses e roupas de quem anda pela cidade, em pixels a partir dos pés. */

export interface Pose {
  legs: string
  arms: string
}

export const STANDING: Pose = {
  legs: 'M-1.2-7L-1.4-.6M1.2-7L1.4-.6',
  arms: 'M-2.4-12.2L-3.3-7.6M2.4-12.2L3.3-7.6',
}

export const WALKING: Pose = {
  legs: 'M-.6-7L-2.6-.8M.6-7L2.2-3.8L2.4-.6',
  arms: 'M-2.4-12.2L-4-8.4M2.4-12.2L3.9-8.8',
}

export type Outfit = 'teal' | 'cream' | 'amber' | 'clay' | 'navy'
