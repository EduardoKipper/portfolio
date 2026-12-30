import { act, fireEvent, render, screen } from '@testing-library/react'
import axe from 'axe-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderRoute } from '../test/renderRoute'
import { DragonGame } from './DragonGame'
import { HEARTS, SCALES } from './fight'
import { texts } from './texts'
import type { ChallengeProps } from './types'

// Aqui importa a luta; cada desafio tem o seu teste.
vi.mock('./challenges', () => {
  const Stub = ({ onDone }: ChallengeProps) => (
    <>
      <button type="button" onClick={() => onDone({ success: true })}>
        acertar
      </button>
      <button type="button" onClick={() => onDone({ success: false, reason: 'late' })}>
        errar
      </button>
    </>
  )
  return { challenges: { warrior: Stub, archer: Stub, sorcerer: Stub, bard: Stub } }
})

const { classes, footer, lost, title, leave, otherClass, mute, unmute } = texts.pt

function choose(name: string) {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name}`) }))
}

function play(answer: 'acertar' | 'errar', rounds: number) {
  for (let round = 0; round < rounds; round += 1) {
    fireEvent.click(screen.getByRole('button', { name: answer }))
    act(() => void vi.advanceTimersByTime(2000))
  }
}

describe('dragão do rodapé', () => {
  const onClose = vi.fn()
  const onEnd = vi.fn()

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => vi.useRealTimers())

  const open = () => render(<DragonGame locale="pt" onClose={onClose} onEnd={onEnd} />)

  it('oferece as quatro classes', () => {
    open()
    expect(screen.getByRole('dialog', { name: title })).toBeInTheDocument()
    for (const { name } of Object.values(classes)) {
      expect(screen.getByRole('button', { name: new RegExp(`^${name}`) })).toBeInTheDocument()
    }
  })

  it('vence com uma resposta certa por escama e muda o rodapé', () => {
    open()
    choose(classes.warrior.name)
    play('acertar', SCALES)
    expect(screen.getByRole('heading', { name: classes.warrior.won.title })).toBeInTheDocument()
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(footer.beaten)
  })

  it('com o bardo, ninguém sai ferido', () => {
    open()
    choose(classes.bard.name)
    play('acertar', SCALES)
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(footer.slept)
  })

  it('vira carvão quando acabam os corações e deixa trocar de classe', () => {
    open()
    choose(classes.sorcerer.name)
    play('errar', HEARTS)
    expect(screen.getByRole('heading', { name: lost.title })).toBeInTheDocument()
    expect(onEnd).toHaveBeenCalledExactlyOnceWith(footer.lost)
    fireEvent.click(screen.getByRole('button', { name: otherClass }))
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument()
  })

  it('conta a rodada em voz alta e mostra os corações que restam', () => {
    open()
    choose(classes.archer.name)
    fireEvent.click(screen.getByRole('button', { name: 'errar' }))
    expect(screen.getByRole('status')).toHaveTextContent(classes.archer.misses.late ?? '')
    expect(screen.getByRole('img', { name: /2 de 3 corações/ })).toBeInTheDocument()
  })

  it('liga e desliga o som, também no meio da luta', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: mute }))
    choose(classes.archer.name)
    fireEvent.click(screen.getByRole('button', { name: unmute }))
    expect(screen.getByRole('button', { name: mute })).toBeInTheDocument()
  })

  it('sai a qualquer momento', () => {
    open()
    choose(classes.archer.name)
    fireEvent.click(screen.getByRole('button', { name: leave }))
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('não tem violações de acessibilidade na escolha nem na luta', async () => {
    vi.useRealTimers()
    const { container } = open()
    const check = async () => {
      const { violations } = await axe.run(container, {
        rules: { 'color-contrast': { enabled: false } },
      })
      return violations.map(({ id }) => id)
    }
    expect(await check()).toEqual([])
    choose(classes.bard.name)
    expect(await check()).toEqual([])
  })
})

it('acorda pela última frase do rodapé', async () => {
  renderRoute('/contato')
  fireEvent.click(await screen.findByRole('button', { name: /^Ainda\./ }))
  expect(await screen.findByRole('dialog', { name: title })).toBeInTheDocument()
})
