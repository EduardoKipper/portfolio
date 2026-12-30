import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getContent } from '../../i18n/content'
import { CityScene } from './CityScene'
import {
  LENGTH,
  cars,
  houses,
  isBehind,
  lanes,
  marker,
  pieces,
  poseAt,
  type Car,
  type Piece,
  type Pose,
} from './cityPlan'
import { MEDIAN, laneLines, streets } from './cityShapes'
import { createTraffic, type Traffic } from './cityTraffic'
import { SCALE, VIEW, leanOf, project } from './cityView'

const follows = (first: Element, second: Element) =>
  Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING)

function renderCity(caption?: string) {
  const { container } = render(
    <CityScene caption={caption}>
      <p>Texto do movimento</p>
    </CityScene>,
  )
  const svg = container.querySelector('svg')!
  const ring = container.querySelector('.city__ring')!
  // Depois do anel vêm as peças da planta, um grupo para cada uma, na ordem de pintura.
  const shapes = () => [...svg.children].slice([...svg.children].indexOf(ring) + 1)
  const shapeOf = (piece: Piece) => shapes()[pieces.indexOf(piece)]
  return { container, svg, ring, shapes, shapeOf }
}

/** Simula um navegador com movimento ligado e a cena fora da tela, ou já dentro dela. */
function waitOffScreen(isIntersecting = false) {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      notify: IntersectionObserverCallback
      constructor(notify: IntersectionObserverCallback) {
        this.notify = notify
      }
      observe() {
        const box = { height: 0 }
        const entry = { isIntersecting, intersectionRect: box, boundingClientRect: box }
        this.notify([entry as IntersectionObserverEntry], {} as IntersectionObserver)
      }
      disconnect() {}
    },
  )
}

type Spot = readonly [x: number, y: number]

/** Lugar, direção e cantos de um carro. */
function outline({ model }: Car, { x, y, heading }: Pose) {
  const angle = (heading * Math.PI) / 180
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)]
  const at = (ahead: number, right: number): Spot => [
    x + ahead * dx - right * dy,
    y + ahead * dy + right * dx,
  ]
  const [long, wide] = [LENGTH[model] / 2, model === 'truck' ? 0.23 : 0.2]
  const corners = [at(long, -wide), at(long, wide), at(-long, wide), at(-long, -wide)]
  const drawn = drawnBox(model, { x, y, heading })
  // As rodas são os dois cantos de baixo do desenho, um pouco para dentro.
  const [back, front] = drawn
  const wheels = [0.2, 0.8].map((part): Spot => [
    back[0] + (front[0] - back[0]) * part,
    back[1] + (front[1] - back[1]) * part,
  ])
  return { at: at(0, 0), heading, dx, dy, corners, drawn, wheels }
}

/** Contorno do desenho na tela, com a mesma inclinação que ele recebe na cena. */
function drawnBox(model: Car['model'], { x, y, heading }: Pose): Spot[] {
  const [turn, stretch] = leanOf(heading)
    .match(/-?[\d.]+/g)!
    .map(Number)
  const angle = (turn * Math.PI) / 180
  const [cx, cy] = project(x, y)
  const [half, top] = [(LENGTH[model] / 2) * SCALE, model === 'truck' ? -70 : -40]
  const box: Spot[] = [
    [-half, 0],
    [half, 0],
    [half, top],
    [-half, top],
  ]
  return box.map(([px, py]) => [
    cx + px * stretch * Math.cos(angle) - py * Math.sin(angle),
    cy + px * stretch * Math.sin(angle) + py * Math.cos(angle),
  ])
}

type Outline = ReturnType<typeof outline>

const inQueue = new Map(cars.map((car) => [car, outline(car, poseAt(lanes[car.lane], car.stop))]))
const parked = (car: Car) => inQueue.get(car)!

/** Mais longe do que isso, um carro não encosta no outro nem chega a escondê-lo. */
const isNear = ({ at: [x, y] }: Outline, { at: [otherX, otherY] }: Outline) =>
  Math.hypot(x - otherX, y - otherY) < 2.7

/** Duas figuras só se tocam quando se sobrepõem em todas as direções dos lados delas. */
const meet = (first: Spot[], second: Spot[]) =>
  [first, second].every((shape) =>
    shape.every(([x, y], index) => {
      const [nextX, nextY] = shape[(index + 1) % shape.length]
      const [ax, ay] = [nextY - y, x - nextX]
      const [a, b] = [first, second].map((spots) => spots.map(([sx, sy]) => sx * ax + sy * ay))
      return Math.max(...a) > Math.min(...b) && Math.max(...b) > Math.min(...a)
    }),
  )

const collide = (first: Outline, second: Outline) => meet(first.corners, second.corners)

/** Quem está mais embaixo na tela está mais perto de quem olha. Meia roda não conta. */
const isInFront = (first: Outline, second: Outline) =>
  project(...first.at)[1] > project(...second.at)[1] + 4

/** Folga em volta da rua, em pixels do desenho: a grossura do traço e a roda que passa dela. */
const SLACK = 6

/** Dentro da figura ou encostado nela. */
function isOn(shape: Spot[], [x, y]: Spot) {
  let isInside = false
  let closest = Infinity
  shape.forEach(([ax, ay], index) => {
    const [bx, by] = shape[(index + 1) % shape.length]
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) isInside = !isInside
    const along = ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)
    const part = Math.min(1, Math.max(0, along))
    closest = Math.min(closest, Math.hypot(x - ax - part * (bx - ax), y - ay - part * (by - ay)))
  })
  return isInside || closest < SLACK
}

/** Se a roda está em alguma rua do desenho: a do bairro, a da frente dele, a ponte ou a rodovia. */
function isOnStreet(wheel: Spot) {
  const [, y] = wheel
  const { fast, backFast, back } = laneLines
  const isOnHighway =
    (y > streets.slope[2][1] - SLACK && y < fast + SLACK) ||
    (y > backFast - SLACK && y < back + SLACK)
  return isOnHighway || Object.values(streets).some((street) => isOn(street, wheel))
}

const lineOf = (name: Car['lane']) => cars.filter(({ lane }) => lane === name)

const spriteOf = (use: Element) => use.getAttribute('href')!.slice(1)

describe('cena da cidade', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('é decorativa: quem conta a cena é o texto do movimento e a legenda', () => {
    const { container, svg } = renderCity('Cidade engarrafada')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('focusable', 'false')
    expect(screen.getByText('Texto do movimento')).toBeInTheDocument()
    expect(screen.getByText('Cidade engarrafada')).toHaveClass('meta')
    // Sem JavaScript ou com movimento reduzido, a cena já nasce no estado final.
    expect(container.querySelector('.city__scene')).not.toHaveAttribute('data-entrance')
  })

  it('não deixa espaço para a legenda quando ela não existe', () => {
    const { container } = renderCity()
    expect(container.querySelector('.meta')).toBeNull()
    expect(container.querySelector('.city__caption')).toBeNull()
  })

  it('desenha o marcador por cima da rua e depois das casas de trás', () => {
    const { container, ring, shapeOf } = renderCity()
    const pin = shapeOf(marker)
    expect(pin.querySelector('.city__pin')).not.toBeNull()

    const asphalt = [...container.querySelectorAll('.city__roads')]
    expect(asphalt.length).toBeGreaterThan(0)
    for (const road of asphalt) {
      expect(follows(road, ring)).toBe(true)
      expect(follows(road, pin)).toBe(true)
    }

    const behind = houses.filter((house) => isBehind(house, marker))
    expect(behind.length).toBeGreaterThan(0)
    for (const house of behind) expect(follows(shapeOf(house), pin)).toBe(true)
  })

  it('não usa filtro, que seria refeito a cada quadro da animação', () => {
    expect(renderCity().container.querySelector('filter')).toBeNull()
  })

  it('não estaciona ninguém fora do quadro', () => {
    const outside = cars.filter((car) => {
      const across = parked(car).drawn.map(([x]) => x)
      return Math.min(...across) >= VIEW.w || Math.max(...across) <= 0
    })
    expect(outside.map(nameOf)).toEqual([])
  })

  it('pinta de trás para a frente: nada cobre o que está na frente dele', () => {
    const { shapes } = renderCity()
    expect(shapes()).toHaveLength(pieces.length)
    pieces.forEach((piece, index) => {
      expect(pieces.slice(index + 1).filter((later) => isBehind(later, piece))).toEqual([])
    })
  })

  it('vira cada carro para onde a faixa dele anda, na mão certa', () => {
    const { shapeOf } = renderCity()
    for (const car of cars) {
      const { at, heading, dx, dy } = parked(car)
      const [x, y] = at
      // No Brasil se dirige pela direita: o meio da rua fica à esquerda de quem dirige.
      expect(y < 0 ? -x * dy : (project(x, y)[1] - MEDIAN) * dx).toBeGreaterThan(0)

      const drawn = [...shapeOf(car).querySelectorAll('use')]
      expect(drawn).toHaveLength(1)
      expect(spriteOf(drawn[0])).toMatch(new RegExp(`-${car.model}-${heading}$`))
    }
  })

  it('forma a fila da rua do bairro para trás, cada carro virado para o da frente', () => {
    const exit = lineOf('exit').map(parked)
    // A rua do bairro encontra a rodovia na origem da planta.
    expect(exit[0].at[1]).toBeLessThan(0)
    expect(exit.at(-1)!.at[1]).toBeGreaterThan(0)

    for (const line of [exit, lineOf('fast').map(parked)]) {
      line.slice(1).forEach(({ at, heading }, index) => {
        const ahead = line[index]
        const angle = Math.atan2(ahead.at[1] - at[1], ahead.at[0] - at[0])
        const toward = ((angle * 180) / Math.PI + 360) % 360
        // Na curva, quem vai na frente já virou mais: a linha entre os dois fica entre as direções.
        expect(toward).toBeGreaterThan(heading - 1)
        expect(toward).toBeLessThan(ahead.heading + 1)
      })
    }
  })

  it('para os carros perto uns dos outros, sem bater nem sair da rua desenhada', () => {
    for (const name of ['exit', 'fast'] as const) {
      const line = lineOf(name)
      line.slice(1).forEach(({ stop, model }, index) => {
        const ahead = line[index]
        const gap = stop - LENGTH[model] / 2 - (ahead.stop + LENGTH[ahead.model] / 2)
        expect(gap).toBeGreaterThan(0.1)
        expect(gap).toBeLessThan(0.6)
      })
    }

    const all = cars.map(parked)
    all.forEach((car, index) => {
      expect(car.wheels.filter((wheel) => !isOnStreet(wheel))).toEqual([])
      expect(all.slice(index + 1).filter((other) => collide(car, other))).toEqual([])
    })
  })

  it('na rodovia, as rodas ficam na linha do chão da faixa', () => {
    const straight = cars.filter((car) => parked(car).heading % 180 === 0)
    expect(new Set(straight.map(({ lane }) => lane)).size).toBe(4)
    for (const car of straight) {
      for (const [, y] of parked(car).wheels) {
        expect(Math.abs(y - laneLines[car.lane])).toBeLessThan(4)
      }
    }
  })

  it('na entrada, cada carro da curva tem um desenho por trecho, sem buraco no caminho', () => {
    waitOffScreen()
    const { container, shapeOf } = renderCity()
    expect(container.querySelector('.city__scene')).toHaveAttribute('data-entrance', 'waiting')

    const poses = [...shapeOf(lineOf('exit')[0]).querySelectorAll('use')]
    const valueOf = (pose: SVGUseElement, name: string) => Number(pose.style.getPropertyValue(name))
    expect(poses).toHaveLength(lanes.exit.length)
    poses.slice(1).forEach((pose, index) => {
      expect(valueOf(pose, '--from')).toBe(valueOf(poses[index], '--to'))
    })
    expect(container.querySelectorAll('.city__pose--passing').length).toBeGreaterThan(0)
  })

  it.each([
    ['parada', () => {}],
    ['na entrada', () => waitOffScreen()],
  ])('só aponta para desenhos que existem, com o prefixo da cena (%s)', (_, prepare) => {
    prepare()
    const { container } = renderCity()
    const ids = [...container.querySelectorAll('[id]')].map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.filter((id) => !id.startsWith('city-'))).toEqual([])
    const used = [...container.querySelectorAll('use')].map(spriteOf)
    expect(used.filter((id) => !ids.includes(id))).toEqual([])
  })
})

const { traffic: labels } = getContent('pt').home.beyond

const FRAME = 1 / 60

interface Frame {
  time: number
  traffic: Traffic
  /** Quem está na cena agora e no quadro anterior. */
  now: Map<Car, Outline>
  before: Map<Car, Outline>
}

/** Roda o trânsito quadro a quadro, com flechadas nesses instantes, até tudo parar. */
function play(shots: number[], check: (frame: Frame) => void = () => {}) {
  const traffic = createTraffic()
  const left = [...shots]
  let before = new Map(cars.map((car) => [car, parked(car)]))
  for (let time = 0; time < 30; time += FRAME) {
    if (time >= left[0]) {
      traffic.shoot()
      left.shift()
    }
    const isMoving = traffic.advance(FRAME)
    const now = new Map<Car, Outline>()
    for (const car of cars) {
      const look = traffic.lookOf(car)
      if (look !== 'gone') now.set(car, look === 'parked' ? parked(car) : outline(car, look))
    }
    check({ time: time + FRAME, traffic, now, before })
    before = now
    if (!isMoving && left.length === 0) return { traffic, time: time + FRAME }
  }
  throw new Error('O trânsito não parou.')
}

const orange = cars.filter(({ lane }) => lane === 'exit' || lane === 'fast')
const looksOf = (traffic: Traffic, list: Car[]) => [
  ...new Set(list.map((car) => traffic.lookOf(car))),
]
const nameOf = (car: Car) => `${car.lane} ${lineOf(car.lane).indexOf(car) + 1}`
const turnOf = (from: number, to: number) => Math.abs(((to - from + 540) % 360) - 180)

describe('segredo da cidade: a flechada que destrava', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('destrava com uma flechada e trava com outra, pelo teclado ou pelo mouse', async () => {
    const user = userEvent.setup()
    const { container } = renderCity('Cidade engarrafada')
    const scene = container.querySelector('.city__scene')
    const queued = () => container.querySelectorAll('.city__car use[href*="queue"]')
    expect(queued()).toHaveLength(orange.length)
    expect(container.querySelector('.city__arrow')).toBeNull()

    await user.tab()
    const target = screen.getByRole('button', { name: labels.shoot })
    expect(target).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(queued()).toHaveLength(0)
    expect(scene).toHaveAttribute('data-traffic', 'free')
    expect(scene).toHaveAttribute('data-exit', 'open')
    expect(container.querySelectorAll('.city__arrow')).toHaveLength(1)
    // O alvo continua ali, com outro nome e com o foco.
    expect(target).toHaveAccessibleName(labels.jamAgain)
    expect(target).toHaveFocus()

    await user.click(target)
    expect(queued()).toHaveLength(orange.length)
    expect(scene).toHaveAttribute('data-traffic', 'jammed')
    expect(scene).not.toHaveAttribute('data-exit')
    expect(container.querySelectorAll('.city__arrow')).toHaveLength(1)
    expect(target).toHaveAccessibleName(labels.shoot)
  })

  it('conta a solução no lugar da legenda, sem empurrar o que vem abaixo', () => {
    const { container } = renderCity('Cidade engarrafada')
    const message = container.querySelector('.city__message')!
    expect(message).toHaveAttribute('aria-live', 'polite')
    // A outra legenda reserva o espaço dela, invisível.
    expect(message).toHaveAttribute('data-other', labels.solved)

    fireEvent.click(screen.getByRole('button'))
    expect(container.querySelector('.city__message')).toBe(message)
    expect(message).toHaveTextContent(labels.solved)
    expect(message).toHaveAttribute('data-other', 'Cidade engarrafada')

    fireEvent.click(screen.getByRole('button'))
    expect(message).toHaveTextContent('Cidade engarrafada')
  })

  it('com animação, a fila anda aos poucos e a entrada não toca de novo', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    waitOffScreen(true)
    const { container, shapeOf } = renderCity()
    const scene = container.querySelector('.city__scene')
    expect(scene).toHaveAttribute('data-entrance', 'playing')

    const [first, second] = lineOf('exit')
    const isParked = (car: Car) => !shapeOf(car).matches('.city__car--moving')
    fireEvent.click(screen.getByRole('button'))
    expect(scene).not.toHaveAttribute('data-entrance')
    expect([first, second].map(isParked)).toEqual([true, true])

    act(() => vi.advanceTimersByTime(500))
    expect([first, second].map(isParked)).toEqual([false, true])
    expect(shapeOf(first).querySelector('.city__brake')).toHaveClass('city__brake--off')

    act(() => vi.advanceTimersByTime(4600))
    expect(orange.filter((car) => shapeOf(car).childElementCount > 0)).toEqual([])
    vi.useRealTimers()
  })

  it('anda como fila de verdade: a frente arranca e cada um espera a folga abrir', () => {
    const gapAhead = (now: Map<Car, Outline>, [ahead, car]: Car[]) => {
      const [first, second] = [now.get(ahead)!.at, now.get(car)!.at]
      return Math.hypot(first[0] - second[0], first[1] - second[1])
    }
    const started = new Map<Car, number>()
    const opened: number[] = []
    play([0], ({ time, traffic, now, before }) => {
      for (const car of orange) {
        if (started.has(car) || traffic.lookOf(car) === 'parked') continue
        started.set(car, time)
        const line = lineOf(car.lane)
        const ahead = line[line.indexOf(car) - 1]
        const pair = [ahead, car]
        const all = new Map(cars.map((other) => [other, parked(other)]))
        if (ahead && now.has(ahead)) opened.push(gapAhead(before, pair) - gapAhead(all, pair))
      }
    })
    for (const name of ['exit', 'fast'] as const) {
      const times = lineOf(name).map((car) => started.get(car)!)
      expect(times).toEqual([...times].sort((a, b) => a - b))
      expect(new Set(times).size).toBe(times.length)
    }
    expect(opened).toHaveLength(orange.length - 2)
    expect(Math.min(...opened)).toBeGreaterThan(0.02)
  })

  it('em até 5 segundos a rodovia está livre, a segunda saída aberta e tudo parado', () => {
    const { traffic, time } = play([0])
    expect(time).toBeLessThanOrEqual(5)
    expect(traffic.isOpen()).toBe(true)
    expect(looksOf(traffic, orange)).toEqual(['gone'])
    // Os carros do outro sentido deram a volta e pararam onde estavam.
    expect(looksOf(traffic, [...lineOf('back'), ...lineOf('backFast')])).toEqual(['parked'])
  })

  it('a segunda flechada fecha a saída e forma a mesma fila', () => {
    const { traffic, time } = play([0, 6])
    expect(time - 6).toBeLessThanOrEqual(5)
    expect(traffic.isOpen()).toBe(false)
    expect(looksOf(traffic, cars)).toEqual(['parked'])
  })

  it.each([
    ['uma flechada', [0]],
    ['destrava e trava', [0, 6]],
    ['trava com a fila ainda saindo', [0, 1.5]],
    ['destrava com a fila ainda chegando', [0, 6, 7.2]],
    ['muda de ideia duas vezes no caminho', [0, 2, 2.6]],
  ])('ninguém bate, salta, sai da rua ou anda de lado: %s', (_, shots) => {
    const problems = new Set<string>()
    play(shots, ({ time, now, before }) => {
      const list = [...now]
      list.forEach(([car, shape], index) => {
        const note = (problem: string) => problems.add(`${nameOf(car)} ${problem}`)
        const inView = shape.wheels.filter(([x]) => x > 0 && x < VIEW.w)
        if (!inView.every(isOnStreet)) note(`fora da rua em ${time.toFixed(2)} s`)
        for (const [other, otherShape] of list.slice(index + 1)) {
          if (!isNear(shape, otherShape)) continue
          if (collide(shape, otherShape)) note(`bate em ${nameOf(other)} em ${time.toFixed(2)} s`)
        }

        const last = before.get(car)
        // Quem segue no outro sentido sai por um lado da cena e volta pelo outro.
        if (!last || !orange.includes(car)) return
        const [dx, dy] = [shape.at[0] - last.at[0], shape.at[1] - last.at[1]]
        const moved = Math.hypot(dx, dy)
        if (moved > 0.45) note(`salta em ${time.toFixed(2)} s`)
        if (turnOf(last.heading, shape.heading) > 20)
          note(`gira de repente em ${time.toFixed(2)} s`)
        const course = (Math.atan2(dy, dx) * 180) / Math.PI
        if (moved > 0.02 && turnOf(shape.heading, course) > 25) {
          note(`anda de lado em ${time.toFixed(2)} s`)
        }
      })
    })
    expect([...problems]).toEqual([])
  })

  it('no caminho, ninguém é pintado por cima de quem está na frente dele', () => {
    const problems = new Set<string>()
    play([0, 6], ({ time, now }) => {
      const painted = pieces.filter((piece) => piece.kind === 'car' && now.has(piece)) as Car[]
      painted.forEach((first, index) => {
        for (const later of painted.slice(index + 1)) {
          const [under, over] = [now.get(first)!, now.get(later)!]
          if (!isInFront(under, over) || !meet(under.drawn, over.drawn)) continue
          problems.add(`${nameOf(later)} por cima de ${nameOf(first)} em ${time.toFixed(2)} s`)
        }
      })
    })
    expect([...problems]).toEqual([])
  })

  it('hidrata sem diferenças a cena que veio pronta do servidor', async () => {
    const scene = <CityScene caption="Cidade engarrafada">Texto do movimento</CityScene>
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
})
