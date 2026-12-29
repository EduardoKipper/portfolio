import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { getContent } from '../i18n/content'
import { ProjectKeys } from './ProjectKeys'

const { home, projects } = getContent('pt')
const featured = projects.items.filter((project) => project.featured).slice(0, 3)

describe('teclado de projetos da capa', () => {
  it('mostra os três projetos em destaque e, por último, a tecla que leva a todos', () => {
    render(<ProjectKeys />, { wrapper: MemoryRouter })
    const keys = screen.getAllByRole('listitem')
    expect(keys).toHaveLength(featured.length + 1)
    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      ...featured.map(({ slug }) => `/projetos/${slug}`),
      '/projetos',
    ])
    expect(
      within(keys[featured.length]).getByRole('link', { name: home.hero.primaryAction.label }),
    ).toBeInTheDocument()
  })

  it('traz em cada tecla o nome e o resultado do projeto', () => {
    render(<ProjectKeys />, { wrapper: MemoryRouter })
    const keys = screen.getAllByRole('listitem')
    featured.forEach((project, index) => {
      expect(
        within(keys[index]).getByRole('heading', { level: 3, name: project.title }),
      ).toBeInTheDocument()
      expect(keys[index]).toHaveTextContent(project.results[0].label)
    })
  })
})
