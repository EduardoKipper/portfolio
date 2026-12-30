import type { ClassId, HeroFigure } from '../types'
import { archer } from './archer'
import { bard } from './bard'
import { sorcerer } from './sorcerer'
import { warrior } from './warrior'

export const heroes: Record<ClassId, HeroFigure> = { warrior, archer, sorcerer, bard }
