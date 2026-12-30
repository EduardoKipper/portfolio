import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ProductionLine, type Station } from './ProductionLine'

const follows = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

function renderLine(stations: Station[]) {
  const { container } = render(<ProductionLine stations={stations} />)
  const runs = [...container.querySelectorAll<SVGGElement>('.line__run')]
  const machines = [...container.querySelectorAll('.line__mouth')].map((mouth) =>
    mouth.closest('.line__station')!,
  )
  const range = (run: SVGGElement) => [
    Number(run.style.getPropertyValue('--start')),
    Number(run.style.getPropertyValue('--end')),
  ]
  return { container, runs, machines, range }
}

describe('ProductionLine', () => {
  it('desenha cada trecho depois da máquina de onde sai e antes da máquina em que entra', () => {
    const { runs, machines } = renderLine([
      { kind: 'machine', amount: 25 },
      { kind: 'stack', amount: 16 },
      { kind: 'machine', amount: 8 },
    ])
    expect(machines).toHaveLength(2)
    expect(runs).toHaveLength(3)
    machines.forEach((machine, index) => {
      expect(follows(runs[index], machine)).toBe(true)
      expect(follows(machine, runs[index + 1])).toBe(true)
    })
  })

  it('troca o item no centro das máquinas, sem sobra nem falta entre os trechos', () => {
    const { runs, range } = renderLine([
      { kind: 'machine', amount: 3 },
      { kind: 'machine', amount: 3 },
      { kind: 'team', amount: 2 },
    ])
    const ranges = runs.map(range)
    ranges.slice(1).forEach(([start], index) => expect(start).toBe(ranges[index][1]))
  })

  it('recorta as caixas pela boca da máquina de cada trecho', () => {
    const { container, runs } = renderLine([
      { kind: 'machine', amount: 3 },
      { kind: 'machine', amount: 3 },
    ])
    const ids = runs.slice(1).map((run) => run.getAttribute('clip-path')?.match(/#(.+)\)/)?.[1])
    expect(new Set(ids).size).toBe(2)
    ids.forEach((id) => expect(container.querySelector(`clipPath[id="${id}"]`)).not.toBeNull())
  })

  it('desenha pilha e equipe antes dos itens que passam na frente delas', () => {
    const { container, runs } = renderLine([
      { kind: 'machine', amount: 3 },
      { kind: 'stack', amount: 4 },
      { kind: 'team', amount: 2 },
    ])
    for (const selector of ['.line__slab', '.line__desk']) {
      const station = container.querySelector(selector)!.closest('.line__station')!
      runs.forEach((run) => expect(follows(station, run)).toBe(true))
    }
  })

  it('desenha uma lâmpada, um maço ou uma mesa por unidade do resultado', () => {
    const { container } = renderLine([
      { kind: 'machine', amount: 25 },
      { kind: 'stack', amount: 16 },
      { kind: 'team', amount: 7 },
    ])
    const [machine, stack, team] = ['.line__mouth', '.line__slab', '.line__desk'].map((selector) =>
      container.querySelector(selector)!.closest('.line__station')!,
    )
    expect(machine.querySelectorAll('.line__light')).toHaveLength(25)
    expect(stack.querySelectorAll('.line__slab')).toHaveLength(16)
    expect(team.querySelectorAll('.line__desk')).toHaveLength(7)
    expect(team.querySelectorAll('.line__light')).toHaveLength(7)
  })

  it('tira os maços de cima para baixo e deixa os últimos no lugar', () => {
    const { container } = renderLine([{ kind: 'stack', amount: 10 }])
    const times = [...container.querySelectorAll<SVGGElement>('.line__slab')].map((slab) =>
      slab.style.getPropertyValue('--at'),
    )
    const leaving = times.filter(Boolean).map(Number)
    expect(times.slice(0, 3)).toEqual(['', '', ''])
    expect(leaving).toEqual([...leaving].sort((a, b) => b - a))
    expect(leaving.at(-1)).toBe(0)
  })

  it('toda cópia aponta para uma peça desenhada uma única vez', () => {
    const { container } = renderLine([
      { kind: 'machine', amount: 3 },
      { kind: 'stack', amount: 4 },
      { kind: 'team', amount: 4 },
      { kind: 'stack', amount: 9 },
    ])
    const ids = [...container.querySelectorAll('[id]')].map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    const copies = [...container.querySelectorAll('use')]
    expect(copies.length).toBeGreaterThan(0)
    copies.forEach((copy) => expect(ids).toContain(copy.getAttribute('href')?.slice(1)))
    expect(container.querySelector('filter')).toBeNull()
    expect(container.innerHTML).not.toMatch(/NaN|undefined/)
  })

  it('funciona sem nenhuma máquina', () => {
    const { runs, machines } = renderLine([{ kind: 'team', amount: 4 }])
    expect(machines).toHaveLength(0)
    expect(runs).toHaveLength(1)
  })
})
