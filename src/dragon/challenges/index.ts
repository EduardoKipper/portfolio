import type { ComponentType } from 'react'
import type { ChallengeProps, ClassId } from '../types'
import { Aim } from './Aim'
import { Lullaby } from './Lullaby'
import { Parry } from './Parry'
import { Runes } from './Runes'

export const challenges: Record<ClassId, ComponentType<ChallengeProps>> = {
  warrior: Parry,
  archer: Aim,
  sorcerer: Runes,
  bard: Lullaby,
}
