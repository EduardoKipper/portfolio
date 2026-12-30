import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getContent } from '../../i18n/content'
import { NightScene } from './NightScene'
import { hideouts } from './nightTerrain'

const { stealth } = getContent('pt').home.beyond

/*
 * O jsdom não mede nada: o arqueiro fica no ponto (0, 0) e a luz tem 1 px de raio. Ele também não
 * tem matchMedia, então a tocha chega ao alvo na hora, como com movimento reduzido.
 */
const onArcher = { clientX: 0, clientY: 0 }
const farAway = { clientX: 300, clientY: 40 }

function renderScene(caption = 'Legenda da cena') {
  const { container, unmount } = render(
    <NightScene caption={caption}>
      <h3>Texto do movimento</h3>
    </NightScene>,
  )
  return {
    container,
    unmount,
    user: userEvent.setup(),
    // O texto do movimento fica no céu: a tocha também passa por cima dele.
    sky: screen.getByRole('heading', { name: 'Texto do movimento' }),
    status: screen.getByText(stealth.hidden),
  }
}

const button = (name: string) => screen.getByRole('button', { name })
const target = () => screen.queryByRole('button', { name: stealth.shoot })

/** Acende a tocha, passa para o alvo e atira, só com o teclado. */
async function shoot(user: ReturnType<typeof userEvent.setup>) {
  button(stealth.light).focus()
  await user.keyboard('{Enter}')
  await user.tab()
  expect(target()).toHaveFocus()
  await user.keyboard('{Enter}')
}

describe('noite com um arqueiro escondido', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sem luz, o estado é "escondido" e o botão oferece a tocha', () => {
    const { container, status } = renderScene()
    expect(status).toHaveAttribute('aria-live', 'polite')
    expect(button(stealth.light)).toBeInTheDocument()
    expect(container.querySelector('[data-detected]')).toBeNull()
  })

  it('o botão revela o arqueiro, anuncia a mudança e troca de rótulo, também pelo teclado', async () => {
    const { user, status } = renderScene()
    await user.tab()
    expect(button(stealth.light)).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(status).toHaveTextContent(stealth.detected)
    expect(button(stealth.unlight)).toHaveFocus()
    await user.click(button(stealth.unlight))
    expect(status).toHaveTextContent(stealth.hidden)
    expect(button(stealth.light)).toBeInTheDocument()
  })

  it('a tocha do mouse só o encontra de perto e se apaga ao sair da cena', async () => {
    const { user, sky, status } = renderScene()
    await user.pointer({ target: sky, coords: farAway })
    expect(status).toHaveTextContent(stealth.hidden)
    await user.pointer({ target: sky, coords: onArcher })
    expect(status).toHaveTextContent(stealth.detected)
    // Quem está com a luz na mão não a acendeu pelo botão.
    expect(button(stealth.light)).toBeInTheDocument()
    await user.pointer({ target: document.body, coords: onArcher })
    expect(status).toHaveTextContent(stealth.hidden)
  })

  it('acesa pelo botão, a tocha fica no arqueiro e não segue o mouse', async () => {
    const { user, sky, status } = renderScene()
    await user.click(button(stealth.light))
    await user.pointer({ target: sky, coords: farAway })
    await user.pointer({ target: document.body, coords: farAway })
    expect(status).toHaveTextContent(stealth.detected)
  })

  it('com movimento, a tocha anda quadro a quadro até o arqueiro', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const { user, status } = renderScene()
    await user.click(button(stealth.light))
    await waitFor(() => expect(status).toHaveTextContent(stealth.detected))
  })

  it('no toque, encostar na paisagem leva a luz até ali e a deixa acesa', async () => {
    const { user, sky, status } = renderScene()
    await user.pointer({ keys: '[TouchA]', target: sky, coords: farAway })
    expect(status).toHaveTextContent(stealth.hidden)
    expect(button(stealth.unlight)).toBeInTheDocument()
    await user.pointer({ keys: '[TouchA]', target: sky, coords: onArcher })
    expect(status).toHaveTextContent(stealth.detected)
  })

  it('rolar a página com o dedo não acende a tocha; deslizar de lado a carrega', async () => {
    const { user, sky, status } = renderScene()
    await user.pointer([
      { keys: '[TouchA>]', target: sky, coords: { clientX: 40, clientY: 400 } },
      { pointerName: 'TouchA', target: sky, coords: { clientX: 36, clientY: 200 } },
    ])
    expect(button(stealth.light)).toBeInTheDocument()
    await user.pointer({ pointerName: 'TouchA', target: sky, coords: onArcher })
    expect(status).toHaveTextContent(stealth.detected)
    expect(button(stealth.unlight)).toBeInTheDocument()
  })

  it('o arqueiro só existe na paisagem iluminada', () => {
    const { container } = renderScene()
    expect(container.querySelector('.night__drawing--dark .night__archer')).toBeNull()
    expect(container.querySelector('.night__drawing--lit .night__archer')).not.toBeNull()
  })

  it('o desenho é ignorado por leitores de tela', () => {
    const { container } = renderScene()
    const drawings = container.querySelectorAll('svg')
    expect(drawings.length).toBeGreaterThan(0)
    for (const drawing of drawings) {
      expect(drawing).toHaveAttribute('aria-hidden', 'true')
      expect(drawing).toHaveAttribute('focusable', 'false')
    }
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('tem ids próprios da cena, e toda referência do desenho existe, até o fim do segredo', async () => {
    const { container, user } = renderScene()
    for (let hits = 0; ; hits += 1) {
      const ids = [...container.querySelectorAll('[id]')].map(({ id }) => id)
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids.filter((id) => !id.startsWith('night-'))).toEqual([])
      const used = [...container.innerHTML.matchAll(/(?:href="|url\()#([\w-]+)/g)].map(
        ([, id]) => id,
      )
      expect(used.filter((id) => !ids.includes(id))).toEqual([])
      if (hits === hideouts.length) break
      await shoot(user)
    }
  })

  it('hidrata sem diferenças a cena que veio pronta do servidor', async () => {
    const scene = <NightScene caption="Legenda da cena">Texto do movimento</NightScene>
    const container = document.createElement('div')
    container.innerHTML = renderToString(scene)
    const onRecoverableError = vi.fn()
    // Diferença em atributo não chega ao onRecoverableError: o React só avisa no console.
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const root = await act(async () => hydrateRoot(container, scene, { onRecoverableError }))
    expect(onRecoverableError).not.toHaveBeenCalled()
    expect(logged).not.toHaveBeenCalled()
    logged.mockRestore()
    act(() => root.unmount())
  })

  it('a paisagem é sempre a mesma, no pré-render e no navegador', async () => {
    const load = async () => [
      await import('./nightTerrain'),
      await import('./nightShapes'),
      await import('./nightArcher'),
      await import('./nightRunner'),
      await import('./nightGraphite'),
    ]
    const drawn = await load()
    vi.resetModules()
    const again = await load()
    expect(again[1]).not.toBe(drawn[1])
    expect(JSON.stringify(again)).toBe(JSON.stringify(drawn))
    expect(JSON.stringify(drawn)).not.toMatch(/NaN|undefined/)
  })

  it('a versão iluminada repete as mesmas peças da escura, sem desenhá-las de novo', () => {
    const { container } = renderScene()
    const pieces = (look: string) =>
      [...container.querySelectorAll(`.night__camera.night__drawing--${look} > g > use`)].map(
        (use) => use.getAttribute('href'),
      )
    expect(pieces('dark').length).toBeGreaterThan(8)
    expect(pieces('lit')).toEqual(expect.arrayContaining(pieces('dark')))
  })

  it('é tudo lápis: sem degradê, filtro nem círculo', () => {
    const { container } = renderScene()
    expect(
      container.querySelector('linearGradient, radialGradient, filter, circle, ellipse'),
    ).toBeNull()
  })

  it('mostra a legenda, que some quando não existe', () => {
    const { container, unmount } = renderScene()
    expect(container.querySelector('.night__caption')).toHaveTextContent('Legenda da cena')
    unmount()
    expect(renderScene('').container.querySelector('.night__caption')).toBeNull()
  })
})

describe('segredo da noite: as flechadas', () => {
  const caption = (container: HTMLElement) => container.querySelector('.night__caption')
  const arrows = (container: HTMLElement) =>
    container.querySelectorAll('.night__drawing--dark .night__arrow').length

  it('só dá para atirar nele depois de encontrá-lo', async () => {
    const { user } = renderScene()
    expect(target()).toBeNull()
    await user.click(button(stealth.light))
    expect(target()).toBeInTheDocument()
    await user.click(button(stealth.unlight))
    expect(target()).toBeNull()
  })

  it('nas duas primeiras flechadas ele troca de lugar; na terceira, foge; chamado, volta', async () => {
    const { container, user, status } = renderScene()
    const scene = container.querySelector<HTMLElement>('.night')!
    const place = () => scene.style.getPropertyValue('--night-hide-x')
    const places = [place()]

    for (const [index, line] of stealth.dodges.entries()) {
      await shoot(user)
      expect(caption(container)).toHaveTextContent(line)
      // Já está escondido de novo, com a tocha apagada e uma flecha cravada onde ele estava.
      expect(status).toHaveTextContent(stealth.hidden)
      expect(button(stealth.light)).toHaveFocus()
      expect(arrows(container)).toBe(index + 1)
      places.push(place())
    }
    expect(new Set(places).size).toBe(hideouts.length)
    expect(container.querySelector('.night__runner')).toBeNull()

    await shoot(user)
    expect(caption(container)).toHaveTextContent(stealth.fled)
    expect(status).toHaveTextContent(stealth.gone)
    expect(container.querySelector('.night__runner')).not.toBeNull()
    expect(target()).toBeNull()

    expect(button(stealth.callBack)).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(caption(container)).toHaveTextContent('Legenda da cena')
    expect(status).toHaveTextContent(stealth.hidden)
    expect(place()).toBe(places[0])
    expect(arrows(container)).toBe(0)
    expect(container.querySelector('.night__runner')).toBeNull()

    // E dá para começar tudo de novo.
    await shoot(user)
    expect(caption(container)).toHaveTextContent(stealth.dodges[0])
  })

  it('no toque, o primeiro ilumina e o segundo, em cima dele, atira', async () => {
    const { container, user, sky, status } = renderScene()
    await user.pointer({ keys: '[TouchA]', target: sky, coords: onArcher })
    expect(status).toHaveTextContent(stealth.detected)
    expect(caption(container)).toHaveTextContent('Legenda da cena')
    await user.pointer({ keys: '[TouchA]', target: target()!, coords: onArcher })
    expect(caption(container)).toHaveTextContent(stealth.dodges[0])
    expect(status).toHaveTextContent(stealth.hidden)
    expect(button(stealth.light)).toBeInTheDocument()
  })

  it('o clique do toque que o iluminou não conta como flechada', () => {
    const { container, sky } = renderScene()
    const finger = { pointerType: 'touch', ...onArcher }
    fireEvent.pointerDown(sky, finger)
    fireEvent.pointerUp(sky, finger)
    // O alvo surgiu debaixo do dedo antes do clique.
    fireEvent.click(target()!, { detail: 1 })
    expect(caption(container)).toHaveTextContent('Legenda da cena')
    fireEvent.pointerDown(target()!, finger)
    fireEvent.pointerUp(target()!, finger)
    fireEvent.click(target()!, { detail: 1 })
    expect(caption(container)).toHaveTextContent(stealth.dodges[0])
  })

  it('com o mouse, a luz continua no ponteiro e o arqueiro já não está nela', async () => {
    const { container, user, sky, status } = renderScene()
    const scene = container.querySelector<HTMLElement>('.night')!
    // No jsdom nada tem posição: o esconderijo passa a ficar na coluna que a cena informa ao CSS.
    vi.spyOn(container.querySelector('.night__spot')!, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(Number(scene.style.getPropertyValue('--night-hide-x')), 0, 0, 0),
    )
    const [grass, pine] = hideouts.map(({ x }) => ({ clientX: x, clientY: 0 }))
    await user.pointer({ target: sky, coords: grass })
    await user.pointer({ keys: '[MouseLeft]', target: target()!, coords: grass })
    expect(caption(container)).toHaveTextContent(stealth.dodges[0])
    expect(status).toHaveTextContent(stealth.hidden)
    expect(target()).toBeNull()
    const torch = container.querySelector<HTMLElement>('.night__torch')!
    expect(torch.style.opacity).toBe('1')
    expect(torch.style.transform).toBe(`translate3d(${grass.clientX - pine.clientX}px, 0px, 0)`)
    await user.pointer({ target: sky, coords: pine })
    expect(status).toHaveTextContent(stealth.detected)
  })

  it('o alvo que some entrega o foco ao botão da tocha', async () => {
    const { user, sky } = renderScene()
    await user.pointer({ target: sky, coords: onArcher })
    act(() => target()!.focus())
    await user.pointer({ target: sky, coords: farAway })
    expect(target()).toBeNull()
    expect(button(stealth.light)).toHaveFocus()
  })

  it('a fala dele toma o lugar da legenda, que já reserva a altura da maior', async () => {
    const { container, user } = renderScene()
    const region = caption(container)
    expect(region).toHaveAttribute('aria-live', 'polite')
    expect(region).toHaveAttribute('data-caption', 'Legenda da cena')
    expect(region).toHaveAttribute('data-fled', stealth.fled)
    await shoot(user)
    expect(caption(container)).toBe(region)
  })

  it('a câmera vai atrás dele, mas o céu fica: as luas não passam por trás do texto', () => {
    const { container } = renderScene()
    expect(container.querySelectorAll('.night__camera')).toHaveLength(3)
    expect(container.querySelector('#night-sky .night__moons')).not.toBeNull()
    expect(container.querySelectorAll('.night__sky use[href="#night-sky"]')).toHaveLength(2)
    expect(container.querySelector('.night__camera use[href="#night-sky"]')).toBeNull()
  })

  it('de um esconderijo ao outro há mais de duas vezes o raio da tocha', () => {
    // Maior raio usado nas telas largas, em unidades do desenho: 11rem numa cena de 42,5rem.
    const radius = (11 / 42.5) * 700
    const lights = hideouts.map(({ x, y, scale }) => [x + 28 * scale, y - 112 * scale])
    for (const [index, [x, y]] of lights.entries())
      for (const [otherX, otherY] of lights.slice(index + 1))
        expect(Math.hypot(x - otherX, y - otherY)).toBeGreaterThan(2 * radius)
  })
})
