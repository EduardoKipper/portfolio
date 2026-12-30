import { describe, expect, it } from 'vitest'
import measured from '../../../docs/estilo-ek/regras.json'
import { RULES, sketch, type Pencil } from './pencil'

const square = (pencil: Pencil) =>
  pencil.plane(
    [
      [0, 0],
      [60, 0],
      [60, 60],
      [0, 60],
    ],
    2,
  )

describe('lápis E.K.', () => {
  it('usa os números medidos nos desenhos do Eduardo', () => {
    expect(RULES).toEqual({
      widthVariation: measured.variacaoNoTraco.valor,
      tip: measured.pontaSobreMeio.valor,
      looseEnds: measured.pontasSoltas.valor,
      emphasis: measured.larguraEnfase.valor,
      hatchGap: measured.passoHachura.valor,
      linePressure: measured.pressaoContorno.valor,
      strongPressure: measured.pressaoEnfase.valor,
    })
  })

  it('repete o mesmo desenho para a mesma semente, no servidor e no navegador', () => {
    expect(sketch(1, square)).toEqual(sketch(1, square))
    expect(sketch(1, square)).not.toEqual(sketch(2, square))
  })

  it('pinta o plano, risca a hachura e só depois traça o contorno', () => {
    const marks = sketch(1, square)
    expect(marks.map(({ name }) => name)).toEqual([
      'pencil__rub-2',
      'pencil__hatch-2',
      'pencil__line',
    ])
    for (const { d } of marks) expect(d).not.toMatch(/NaN|undefined/)
  })
})
