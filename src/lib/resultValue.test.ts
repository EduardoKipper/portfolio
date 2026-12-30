import { describe, expect, it } from 'vitest'
import { isAboutPeople, numericAmount, splitValue } from './resultValue'

describe('valor de um resultado', () => {
  it('separa prefixo, número e unidade', () => {
    expect(splitValue('10 h/semana')).toEqual({ prefix: '', amount: '10', unit: 'h/semana' })
    expect(splitValue('Cerca de 5 h/quinzena')).toEqual({
      prefix: 'Cerca de',
      amount: '5',
      unit: 'h/quinzena',
    })
  })

  it('mantém inteiros os números com separador', () => {
    expect(splitValue('R$ 1.500/mês')).toEqual({ prefix: 'R$', amount: '1.500', unit: '/mês' })
    expect(splitValue('1,5 h/dia')).toEqual({ prefix: '', amount: '1,5', unit: 'h/dia' })
    expect(numericAmount('R$ 1.500/mês')).toBe(1500)
    expect(numericAmount('1,200 hours')).toBe(1200)
    expect(numericAmount('1,5 h/dia')).toBe(1.5)
  })

  it('devolve nulo quando não há número', () => {
    expect(splitValue('Sem número')).toBeNull()
    expect(numericAmount('Sem número')).toBeNull()
  })

  it('reconhece resultados sobre pessoas nos dois idiomas', () => {
    expect(isAboutPeople('6 pessoas')).toBe(true)
    expect(isAboutPeople('6 people')).toBe(true)
    expect(isAboutPeople('Gerenciamento de equipe')).toBe(true)
    expect(isAboutPeople('Team management')).toBe(true)
    expect(isAboutPeople('10 h/semana')).toBe(false)
  })
})
