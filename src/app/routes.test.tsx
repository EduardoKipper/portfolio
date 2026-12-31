import { cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { startArrowCursor, toggleArrowCursor } from '../cursor/arrowCursor'
import { getContent } from '../i18n/content'
import { renderRoute } from '../test/renderRoute'

const h1 = () => screen.getByRole('heading', { level: 1 })

/* Títulos com voz própria mudam com a redação do site: os testes leem os do conteúdo. */
const pt = getContent('pt')
const en = getContent('en')

describe('rotas', () => {
  it('abre a página principal em português na raiz', async () => {
    renderRoute('/')
    expect(h1()).toHaveTextContent('Eduardo Kipper')
    expect(h1()).toHaveTextContent('Desenvolvedor Full Stack')
    await waitFor(() => expect(document.documentElement.lang).toBe('pt-BR'))
  })

  it('abre a página principal em inglês em /en', async () => {
    renderRoute('/en')
    expect(h1()).toHaveTextContent('Full Stack Developer')
    await waitFor(() => expect(document.documentElement.lang).toBe('en'))
  })

  it('mostra o detalhe de um projeto em português', () => {
    renderRoute('/projetos/automacao-hotelbeds')
    expect(h1()).toHaveTextContent('Automação Hotelbeds')
    expect(screen.getByRole('link', { name: 'Voltar aos projetos' })).toHaveAttribute(
      'href',
      '/projetos',
    )
    expect(screen.getByText('Menos trabalho manual')).toBeInTheDocument()
  })

  it('usa o caminho em inglês para o detalhe de projeto', () => {
    renderRoute('/en/projects/automacao-hotelbeds')
    expect(h1()).toHaveTextContent('Hotelbeds automation')
    expect(screen.getByRole('link', { name: 'Back to projects' })).toHaveAttribute(
      'href',
      '/en/projects',
    )
  })

  it('mostra a página não encontrada para projeto inexistente', () => {
    renderRoute('/projetos/nao-existe')
    expect(h1()).toHaveTextContent(pt.site.notFound.title)
  })

  it('mostra a página não encontrada no idioma da rota', () => {
    renderRoute('/en/qualquer-coisa')
    expect(h1()).toHaveTextContent(en.site.notFound.title)
    expect(screen.getByRole('link', { name: 'Back to portfolio' })).toHaveAttribute('href', '/en')
  })

  it('atualiza o título da aba ao navegar', async () => {
    renderRoute('/en/projects/automacao-caixa')
    await waitFor(() => expect(document.title).toBe('Cash process automation — Eduardo Kipper'))
  })

  it('oferece o link para pular ao conteúdo', () => {
    renderRoute('/')
    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute(
      'href',
      '#conteudo',
    )
  })
})

describe('página principal', () => {
  it('traz projetos, resultados e o convite da história, sem as seções das outras páginas', () => {
    renderRoute('/')
    const titles = screen.getAllByRole('heading', { level: 2 }).map((title) => title.textContent)
    expect(titles).toEqual([
      pt.home.hero.projectsLabel,
      pt.home.highlights.title,
      pt.home.beyond.teaser.text,
    ])
    expect(screen.queryByRole('heading', { name: pt.home.contact.title })).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: pt.home.projects.title })).not.toBeInTheDocument()
  })

  it('leva a cada página pelo menu', () => {
    renderRoute('/')
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' })
    const hrefs = Object.fromEntries(
      ['Projetos', 'Sobre', 'Experiência', 'Contato'].map((name) => [
        name,
        within(nav).getByRole('link', { name }).getAttribute('href'),
      ]),
    )
    expect(hrefs).toEqual({
      Projetos: '/projetos',
      Sobre: '/sobre',
      Experiência: '/experiencia',
      Contato: '/contato',
    })
  })
})

describe('páginas', () => {
  it('lista todos os projetos com link para o detalhe', () => {
    const { items } = pt.projects
    renderRoute('/projetos')
    expect(h1()).toHaveTextContent(pt.home.projects.title)
    const section = screen.getByRole('region', { name: pt.home.projects.title })
    const links = within(section).getAllByRole('link')
    expect(links).toHaveLength(items.length)
    expect(links[0]).toHaveAttribute('href', `/projetos/${items[0].slug}`)
  })

  it.each([
    ['/projetos/hunit-control', pt, 'https://biancavolpato.com/cases/hunit-control'],
    ['/en/projects/hunit-control', en, 'https://biancavolpato.com/en/cases/hunit-control'],
  ])('credita o design em %s, com o case no mesmo idioma', (path, { site }, href) => {
    renderRoute(path)
    const spec = screen.getByRole('region', { name: site.project.specTitle })
    expect(spec).toHaveTextContent('Bianca Volpato')
    expect(within(spec).getByRole('link', { name: site.project.designCase })).toHaveAttribute(
      'href',
      href,
    )
  })

  it.each([
    ['/projetos/site-hotelaria', pt],
    ['/en/projects/site-hotelaria', en],
  ])('mostra as telas e os links do site de hotelaria em %s', (path, { site, projects }) => {
    renderRoute(path)
    const project = projects.items.find(({ slug }) => slug === 'site-hotelaria')!
    const gallery = screen.getByRole('region', { name: site.project.galleryTitle })
    for (const { alt, src } of project.gallery!) {
      expect(within(gallery).getByRole('link', { name: alt })).toHaveAttribute('href', src)
    }
    const spec = screen.getByRole('region', { name: site.project.specTitle })
    for (const [name, href] of [
      [site.project.repository, project.repositoryUrl],
      [site.project.demo, project.demoUrl],
    ]) {
      expect(within(spec).getByRole('link', { name })).toHaveAttribute('href', href)
    }
  })

  it('abre a tela do projeto por cima da página e volta ao projeto', async () => {
    renderRoute('/projetos/site-hotelaria')
    const { galleryTitle, closeScreen } = pt.site.project
    const [first] = pt.projects.items.find(({ slug }) => slug === 'site-hotelaria')!.gallery!
    const gallery = screen.getByRole('region', { name: galleryTitle })
    await userEvent.click(within(gallery).getByRole('link', { name: first.alt }))

    const viewer = screen.getByRole('dialog', { name: first.caption })
    expect(within(viewer).getByRole('img', { name: first.alt })).toHaveAttribute('src', first.src)
    await userEvent.click(within(viewer).getByRole('button', { name: closeScreen }))
    expect(screen.queryByRole('dialog', { name: first.caption })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
  })

  it('conta a história na página Sobre, sem as competências', () => {
    renderRoute('/sobre')
    const { about, beyond, skills } = pt.home
    expect(h1()).toHaveTextContent(about.title)
    expect(screen.getByRole('heading', { level: 2, name: beyond.title })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: skills.title })).not.toBeInTheDocument()
  })

  it('reúne na página Experiência os trabalhos, as competências e a formação', () => {
    renderRoute('/experiencia')
    const { skills, education } = pt.home
    expect(h1()).toHaveTextContent('Experiência')
    const titles = screen.getAllByRole('heading', { level: 2 }).map((title) => title.textContent)
    expect(titles.filter((title) => [skills.title, education.title].includes(title!))).toEqual([
      skills.title,
      education.title,
    ])
  })

  it('usa os caminhos em inglês nas páginas em inglês', () => {
    renderRoute('/en/about')
    expect(h1()).toHaveTextContent(en.home.about.title)
    const nav = screen.getByRole('navigation', { name: 'Main navigation' })
    expect(within(nav).getByRole('link', { name: 'Projects' })).toHaveAttribute(
      'href',
      '/en/projects',
    )
  })

  it('marca no menu a página aberta, inclusive o detalhe de um projeto', () => {
    renderRoute('/projetos/automacao-caixa')
    const nav = screen.getByRole('navigation', { name: 'Navegação principal' })
    expect(within(nav).getByRole('link', { name: 'Projetos' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(nav).getByRole('link', { name: 'Sobre' })).not.toHaveAttribute('aria-current')
  })

  it('troca de idioma pelo switch mantendo a página', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/projetos/automacao-caixa')
    const toggle = screen.getByRole('switch', { name: 'Versão em inglês' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')

    await user.click(toggle)
    expect(router.state.location.pathname).toBe('/en/projects/automacao-caixa')
    const englishToggle = screen.getByRole('switch', { name: 'English version' })
    expect(englishToggle).toHaveAttribute('aria-checked', 'true')

    englishToggle.focus()
    await user.keyboard(' ')
    expect(router.state.location.pathname).toBe('/projetos/automacao-caixa')
  })

  it('abre e fecha o menu móvel, inclusive com Escape', async () => {
    const user = userEvent.setup()
    renderRoute('/')
    const toggle = screen.getByRole('button', { name: 'Abrir menu' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(toggle).toHaveAccessibleName('Fechar menu')

    await user.keyboard('{Escape}')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveFocus()
  })

  it('expande a lista de cursos', async () => {
    const user = userEvent.setup()
    renderRoute('/experiencia')
    expect(screen.queryByText('CSS: Flexbox e layouts responsivos')).not.toBeInTheDocument()

    const button = screen.getByRole('button', { name: 'Ver todos os cursos' })
    await user.click(button)

    expect(screen.getByText('CSS: Flexbox e layouts responsivos')).toBeInTheDocument()
    expect(button).toHaveAttribute('aria-expanded', 'true')
    expect(button).toHaveTextContent('Mostrar menos cursos')
  })

  it('oferece contato por e-mail', () => {
    renderRoute('/contato')
    expect(screen.getByRole('link', { name: 'Enviar e-mail' })).toHaveAttribute(
      'href',
      'mailto:eduardo.k.rubio@gmail.com',
    )
  })

  it.each([
    ['/', 'Baixar currículo', '/curriculo-eduardo-kipper.pdf'],
    ['/contato', 'Baixar currículo', '/curriculo-eduardo-kipper.pdf'],
    ['/en', 'Download résumé', '/resume-eduardo-kipper.pdf'],
    ['/en/contact', 'Download résumé', '/resume-eduardo-kipper.pdf'],
  ])('oferece em %s o currículo no idioma da página', (path, name, href) => {
    renderRoute(path)
    const link = screen.getByRole('link', { name })
    expect(link).toHaveAttribute('href', href)
    expect(link).toHaveAttribute('download')
  })

  it('convida para a próxima página, na ordem do menu', () => {
    renderRoute('/projetos')
    const next = screen.getByRole('navigation', { name: 'A seguir' })
    expect(within(next).getByRole('link')).toHaveAttribute('href', '/sobre')
  })
})

describe('busca rápida', () => {
  it('abre com Ctrl+K e leva a um projeto', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/')
    await user.keyboard('{Control>}k{/Control}')

    const input = screen.getByRole('combobox', { name: 'Buscar seção, projeto ou link' })
    await user.type(input, 'hotelbeds')
    expect(screen.getAllByRole('option')).toHaveLength(1)

    await user.keyboard('{Enter}')
    expect(router.state.location.pathname).toBe('/projetos/automacao-hotelbeds')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('encontra destinos pelo caminho e troca de idioma', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/projetos/automacao-caixa')
    await user.click(screen.getByRole('button', { name: /Buscar/ }))

    await user.type(screen.getByRole('combobox'), '/en')
    const option = screen.getByRole('option', { name: /Ver em inglês/ })
    expect(option).toHaveAttribute('aria-selected', 'true')

    await user.keyboard('{Enter}')
    expect(router.state.location.pathname).toBe('/en/projects/automacao-caixa')
  })

  it('abre pela capa e encontra o currículo e as seções da página Sobre', async () => {
    const user = userEvent.setup()
    const { router } = renderRoute('/')
    await user.click(screen.getByRole('button', { name: /Para onde você quer ir/ }))

    const input = screen.getByRole('combobox')
    await user.type(input, 'curriculo')
    expect(screen.getByRole('option', { name: /Baixar currículo/ })).toBeInTheDocument()

    await user.clear(input)
    await user.type(input, 'fora do codigo')
    await user.keyboard('{Enter}')
    expect(router.state.location.pathname).toBe('/sobre')
    expect(router.state.location.hash).toBe('#alem')
  })

  it('avisa quando nada é encontrado', async () => {
    const user = userEvent.setup()
    renderRoute('/en')
    await user.keyboard('{Control>}k{/Control}')
    await user.type(screen.getByRole('combobox'), 'zzz')
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    expect(screen.getByText(en.site.palette.noResults)).toBeInTheDocument()
  })

  it('troca a flecha pelo cursor do sistema, e só para quem usa mouse', async () => {
    const user = userEvent.setup()
    renderRoute('/')
    await user.keyboard('{Control>}k{/Control}')
    await user.type(screen.getByRole('combobox'), 'mouse')
    expect(screen.queryAllByRole('option')).toHaveLength(0)
    await user.keyboard('{Escape}')
    cleanup()

    // Tem mouse e pede menos movimento: a página inicial fica na versão parada.
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: /hover: hover|motion: reduce/.test(query),
      addEventListener: vi.fn(),
    }))
    startArrowCursor()
    renderRoute('/')
    await user.keyboard('{Control>}k{/Control}')
    await user.type(screen.getByRole('combobox'), 'mouse')
    await user.click(screen.getByRole('option', { name: pt.site.palette.systemCursor }))
    await waitFor(() => expect(document.documentElement).toHaveAttribute('data-cursor', 'system'))
    toggleArrowCursor()
    vi.unstubAllGlobals()
  })
})
