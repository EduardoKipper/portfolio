import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { getContent } from '../../i18n/content'
import { locales } from '../../i18n/locales'
import { Story } from './Story'
import { StoryTeaser } from './StoryTeaser'

const { beyond } = getContent('pt').home

describe('história Fora do código', () => {
  it('conta os movimentos na ordem do conteúdo, cada um com andamento, título e texto', () => {
    render(<Story />, { wrapper: MemoryRouter })
    const story = screen.getByRole('region', { name: beyond.title })
    expect(story).toHaveAttribute('id', 'alem')
    expect(
      within(story)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(beyond.items.map(({ title }) => title))
    for (const { tempo, text } of beyond.items) {
      expect(story).toHaveTextContent(tempo)
      expect(within(story).getByText(text)).toBeInTheDocument()
    }
  })

  it('traz o piano que toca de verdade', () => {
    render(<Story />, { wrapper: MemoryRouter })
    expect(screen.getByRole('group', { name: beyond.piano.label })).toBeInTheDocument()
  })

  it('fecha ligando os interesses ao trabalho: um projeto e o contato', () => {
    render(<Story />, { wrapper: MemoryRouter })
    const { text, projectLink, contactLink } = beyond.coda
    expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: projectLink.label })).toHaveAttribute(
      'href',
      `/projetos/${projectLink.projectSlug}`,
    )
    expect(screen.getByRole('link', { name: contactLink.label })).toHaveAttribute(
      'href',
      '/contato',
    )
  })

  it.each(locales)('aponta para um projeto que existe (%s)', (locale) => {
    const { home, projects } = getContent(locale)
    const slugs = projects.items.map(({ slug }) => slug)
    expect(slugs).toContain(home.beyond.coda.projectLink.projectSlug)
  })
})

describe('convite da página inicial', () => {
  it('leva direto para a história', () => {
    render(<StoryTeaser />, { wrapper: MemoryRouter })
    expect(screen.getByRole('heading', { level: 2, name: beyond.teaser.text })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: beyond.teaser.link })).toHaveAttribute(
      'href',
      '/sobre#alem',
    )
  })
})
