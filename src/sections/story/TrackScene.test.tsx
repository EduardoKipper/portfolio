import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getContent } from '../../i18n/content'
import {
  ahead,
  circuits,
  courseAt,
  grandstand,
  toTheRight,
  type CircuitName,
  type Point,
} from './trackCourse'
import { TRAIL } from './trackDriver'
import { createLap, planOf } from './trackLap'
import { cornersOf, createDetour, createSkid, SKID_TIME } from './trackSkid'
import { TrackScene } from './TrackScene'

const { lap: lapLabel, crash } = getContent('pt').home.beyond

// São segundos de corrida simulados quadro a quadro: num computador ocupado, demoram.
vi.setConfig({ testTimeout: 20_000 })

/** Deixa a cena andar esse tempo. */
const wait = (milliseconds: number) => act(() => vi.advanceTimersByTime(milliseconds))

function renderTrack(caption?: string) {
  const { container, unmount } = render(
    <TrackScene caption={caption}>
      <p>Texto do movimento</p>
    </TrackScene>,
  )
  const wide = container.querySelector('.track__circuit--wide')!
  const target = container.querySelector<HTMLButtonElement>('.track__target')!
  /** Posição e direção do carro, como estão no desenho. */
  const whereIsTheCar = () =>
    wide
      .querySelector('.track__car')!
      .getAttribute('transform')!
      .match(/-?[\d.]+/g)!
      .map(Number)
  return {
    container,
    unmount,
    wide,
    target,
    askForLap: () => fireEvent.click(container.querySelector('.track__controls button')!),
    clickOnCar: () => fireEvent.click(target),
    whereIsTheCar,
    /** Deixa a cena andar esse tempo e diz quanto o carro andou em cada quadro. */
    watchSteps(milliseconds: number) {
      const steps: number[] = []
      act(() => {
        let [x, y] = whereIsTheCar()
        for (let elapsed = 0; elapsed < milliseconds; elapsed += 16) {
          vi.advanceTimersByTime(16)
          const [nextX, nextY] = whereIsTheCar()
          steps.push(Math.hypot(nextX - x, nextY - y))
          ;[x, y] = [nextX, nextY]
        }
      })
      return steps
    },
  }
}

/** Simula um navegador com movimento ligado; devolve o aviso de que a cena entrou na tela. */
function fakeBrowser() {
  let notify: IntersectionObserverCallback = () => {}
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('no-preference') }))
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        notify = callback
      }
      observe() {}
      disconnect() {}
    },
  )
  return () =>
    act(() => {
      const box = { height: 400 }
      const entry = { isIntersecting: true, intersectionRect: box, boundingClientRect: box }
      notify([entry as IntersectionObserverEntry], {} as IntersectionObserver)
    })
}

describe('corrida vista de cima', () => {
  it('mostra o texto do movimento e a legenda, que some quando não existe', () => {
    const { container, unmount } = renderTrack('Pista vista de cima.')
    expect(screen.getByText('Texto do movimento')).toBeInTheDocument()
    expect(screen.getByText('Pista vista de cima.')).toBeInTheDocument()
    expect(container.querySelectorAll('p')).toHaveLength(2)
    unmount()

    expect(renderTrack().container.querySelectorAll('p')).toHaveLength(1)
  })

  it('o desenho é decorativo: leitores de tela e Tab só encontram o botão da volta e o carro', async () => {
    const { container, target } = renderTrack()
    const drawings = [...container.querySelectorAll('svg')]
    expect(drawings.length).toBeGreaterThan(0)
    for (const drawing of drawings) {
      expect(drawing).toHaveAttribute('aria-hidden', 'true')
      expect(drawing).toHaveAttribute('focusable', 'false')
    }
    const user = userEvent.setup()
    await user.tab()
    expect(container.querySelector('.track__controls button')).toHaveFocus()
    await user.tab()
    expect(target).toHaveFocus()
    expect(target).toHaveAccessibleName(lapLabel)
    await user.tab()
    expect(document.body).toHaveFocus()
  })

  it('cada gradiente, recorte e traço do desenho tem um id só dele, e nenhum falta', () => {
    const { container } = renderTrack()
    const ids = [...container.querySelectorAll('[id]')].map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    const used = [...container.innerHTML.matchAll(/(?:url\(|href=")#([\w-]+)/g)].map(([, id]) => id)
    expect(new Set(used)).toEqual(new Set(ids))
  })

  it('hidrata sem diferenças a página que veio pronta do servidor', async () => {
    const scene = <TrackScene caption="Pista vista de cima.">Texto do movimento</TrackScene>
    const container = document.createElement('div')
    container.innerHTML = renderToString(scene)
    // Diferença em atributo não derruba a hidratação: o React só avisa no console.
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const root = await act(async () => hydrateRoot(container, scene))
    expect(logged).not.toHaveBeenCalled()
    logged.mockRestore()
    act(() => root.unmount())
  })
})

/** O jsdom não calcula o que aparece: aqui, a tela é larga e só mostra uma das proporções. */
function onWideScreen() {
  beforeEach(() => {
    vi.useFakeTimers()
    Element.prototype.checkVisibility = function () {
      return this.matches('.track__circuit--wide *')
    }
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(Element.prototype, 'checkVisibility')
  })
}

describe('volta do carro', () => {
  onWideScreen()

  it('sem JavaScript ou com movimento reduzido, o carro espera parado na largada', () => {
    const { container, whereIsTheCar } = renderTrack()
    wait(6000)
    const { line, car } = circuits.wide
    const [x, y, turned] = whereIsTheCar()
    expect(turned).toBeCloseTo(0, 1)
    // O bico fica atrás da linha, e as rodas, dentro da pista.
    expect(x + car / 2).toBeLessThan(line.x)
    expect(Math.abs(y - line.y)).toBeLessThan(circuits.wide.road / 2)
    expect(container.querySelector('.track__beams')).toBeInTheDocument()
  })

  it('das três proporções do circuito, só anda a que está na tela', () => {
    const { container, askForLap } = renderTrack()
    const places = () =>
      [...container.querySelectorAll('.track__car')].map((car) => car.getAttribute('transform'))
    const [compact, tall, wide] = places()
    askForLap()
    wait(1000)
    expect(places()).toEqual([compact, tall, expect.not.stringContaining(wide!)])
  })

  it('o botão dá outra volta, que termina na largada', () => {
    const { container, askForLap, whereIsTheCar } = renderTrack()
    const parked = whereIsTheCar()

    for (let lap = 0; lap < 2; lap += 1) {
      askForLap()
      wait(2000)
      expect(whereIsTheCar()).not.toEqual(parked)
      wait(3000)
      whereIsTheCar().forEach((value, index) => expect(value).toBeCloseTo(parked[index], 1))
    }
    // Parado o carro, o rastro acaba e nada mais fica em andamento.
    const trail = container.querySelector('.track__circuit--wide .track__trail path')
    expect(trail).toHaveAttribute('d', '')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('o rastro sai das duas lanternas, uma de cada lado da traseira', () => {
    const { container, askForLap, whereIsTheCar } = renderTrack()
    askForLap()
    wait(2000)

    const [x, y, turned] = whereIsTheCar()
    const [cos, sin] = [Math.cos((turned * Math.PI) / 180), Math.sin((turned * Math.PI) / 180)]
    const trail = container.querySelector('.track__circuit--wide .track__trail path')!
    // Começo de cada traço, visto do carro: quanto à frente e quanto à direita dele.
    const lamps = [...trail.getAttribute('d')!.matchAll(/M(-?[\d.]+),(-?[\d.]+)/g)]
      .map(([, left, top]) => [Number(left) - x, Number(top) - y])
      .map(([dx, dy]) => ({ forward: dx * cos + dy * sin, right: dy * cos - dx * sin }))
    expect(lamps).toHaveLength(2)
    for (const { forward } of lamps) expect(forward).toBeCloseTo(-circuits.wide.car / 2, 0)
    expect(lamps[1].right).toBeGreaterThan(circuits.wide.car * 0.1)
    expect(lamps[0].right).toBeCloseTo(-lamps[1].right, 0)
  })

  it('clicar no meio da volta emenda outra, sem salto nem parada na linha', () => {
    const { askForLap, watchSteps } = renderTrack()
    askForLap()
    wait(2500)
    askForLap()

    const steps = watchSteps(4000)
    expect(Math.min(...steps)).toBeGreaterThan(2)
    expect(Math.max(...steps)).toBeLessThan(circuits.wide.car)
  })

  it('ao entrar na tela, dá uma volta sozinho, e uma só', () => {
    const enter = fakeBrowser()
    const { whereIsTheCar } = renderTrack()
    const parked = whereIsTheCar()
    wait(1000)
    expect(whereIsTheCar()).toEqual(parked)

    enter()
    wait(1000)
    expect(whereIsTheCar()).not.toEqual(parked)
    wait(4000)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('para se a pessoa sai da página no meio da volta', () => {
    const { unmount, askForLap } = renderTrack()
    askForLap()
    wait(1000)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('flechada no carro', () => {
  onWideScreen()

  /** Distância de um ponto até o eixo da pista. */
  const fromAxis = ({ x, y }: Point) => {
    const { course } = planOf('wide')
    const axis = Array.from({ length: course.length / 4 }, (_, index) =>
      courseAt(course, index * 4),
    )
    return Math.min(...axis.map((point) => Math.hypot(point.x - x, point.y - y)))
  }

  it('com o carro andando, estoura o pneu: ele sai da pista e a legenda conta', () => {
    const { wide, target, askForLap, clickOnCar, whereIsTheCar } = renderTrack('Pista de cima.')
    askForLap()
    wait(1500)
    expect(target).toHaveAccessibleName(crash.shoot)
    const [x, y] = whereIsTheCar()
    clickOnCar()

    // Começa onde ele estava, sem salto.
    wait(16)
    const [nextX, nextY] = whereIsTheCar()
    expect(Math.hypot(nextX - x, nextY - y)).toBeLessThan(circuits.wide.car)
    expect(screen.getByText(crash.message)).toBeInTheDocument()
    expect(screen.queryByText('Pista de cima.')).not.toBeInTheDocument()

    wait(2000)
    const [restX, restY] = whereIsTheCar()
    expect(fromAxis({ x: restX, y: restY })).toBeGreaterThan(circuits.wide.road / 2)
    expect(target).toHaveAccessibleName(crash.recover)
    expect(wide.querySelector('.track__car .track__arrow')).toBeInTheDocument()
    expect(wide.querySelector('.track__scar')).toHaveAttribute('d', expect.stringMatching(/^M/))
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each(['clique no carro', 'botão da volta'])(
    '%s: ele volta, termina a volta e estaciona na largada; as marcas ficam',
    (how) => {
      const { wide, target, askForLap, clickOnCar, whereIsTheCar, watchSteps } =
        renderTrack('Pista de cima.')
      const parked = whereIsTheCar()
      askForLap()
      wait(1500)
      clickOnCar()
      wait(2000)
      if (how === 'clique no carro') clickOnCar()
      else askForLap()

      expect(screen.getByText('Pista de cima.')).toBeInTheDocument()
      expect(target).toHaveAccessibleName(crash.shoot)
      expect(Math.max(...watchSteps(6000))).toBeLessThan(circuits.wide.car)
      whereIsTheCar().forEach((value, index) => expect(value).toBeCloseTo(parked[index], 1))
      expect(target).toHaveAccessibleName(lapLabel)
      expect(wide.querySelectorAll('.track__marks > *')).toHaveLength(2)
      expect(vi.getTimerCount()).toBe(0)
    },
  )

  it('é generosa: vale perto de onde ele passou há pouco, mas não longe dali', () => {
    const { container, target, askForLap, whereIsTheCar } = renderTrack()
    const stage = container.querySelector('.track__stage')!
    askForLap()
    wait(400)
    const [x, y] = whereIsTheCar()
    wait(150)
    fireEvent.click(stage, { clientX: x, clientY: y - 200 })
    expect(target).toHaveAccessibleName(crash.shoot)
    fireEvent.click(stage, { clientX: x, clientY: y - 20 })
    expect(target).toHaveAccessibleName(crash.recover)
  })

  it('um segundo clique no susto não conta, e o carro parado na largada dá uma volta', () => {
    const { target, clickOnCar } = renderTrack()
    clickOnCar()
    wait(1000)
    clickOnCar()
    wait(200)
    clickOnCar()
    expect(target).toHaveAccessibleName(crash.recover)
  })

  it('pode repetir quantas vezes quiser, e as marcas mais antigas somem', () => {
    const { wide, askForLap, clickOnCar } = renderTrack()
    askForLap()
    for (let shot = 0; shot < 6; shot += 1) {
      wait(500)
      clickOnCar()
      wait(1400)
      clickOnCar()
    }
    expect(wide.querySelectorAll('.track__scar')).toHaveLength(4)
    wait(6000)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('com movimento reduzido, tudo muda na hora', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce)') }))
    const { target, clickOnCar, whereIsTheCar } = renderTrack('Pista de cima.')
    const parked = whereIsTheCar()
    expect(target).toHaveAccessibleName(crash.shoot)
    clickOnCar()
    const [x, y] = whereIsTheCar()
    expect(fromAxis({ x, y })).toBeGreaterThan(circuits.wide.road / 2)
    expect(screen.getByText(crash.message)).toBeInTheDocument()
    clickOnCar()
    expect(whereIsTheCar()).toEqual(parked)
    expect(screen.getByText('Pista de cima.')).toBeInTheDocument()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe.each(Object.keys(circuits) as CircuitName[])('circuito %s', (name) => {
  const { road, car, line: finish } = circuits[name]
  const { course, line, poseAt, start } = planOf(name)

  /** Uma volta inteira, quadro a quadro. */
  function driveLap() {
    const lap = createLap(line, start, TRAIL.seconds)
    const frames = [{ seconds: 0, distance: start, tail: start, pose: poseAt(start) }]
    lap.request()
    while (lap.running || lap.distance(TRAIL.seconds) < lap.distance()) {
      lap.advance(1 / 60)
      const [distance, tail] = [lap.distance(), lap.distance(TRAIL.seconds)]
      frames.push({ seconds: frames.length / 60, distance, tail, pose: poseAt(distance) })
    }
    return frames
  }

  it('fecha: a última reta chega na linha de onde a primeira saiu', () => {
    const end = courseAt(course, course.length - 1e-6)
    expect(end.x).toBeCloseTo(finish.x, 0)
    expect(end.y).toBeCloseTo(finish.y, 0)
    expect(Math.cos(end.heading)).toBeCloseTo(1, 5)
  })

  it('a volta cabe em cinco segundos, freando nas curvas e acelerando nas retas', () => {
    const frames = driveLap()
    expect(frames.at(-1)!.seconds).toBeGreaterThan(4)
    expect(frames.at(-1)!.seconds).toBeLessThanOrEqual(5)

    const speeds = frames.slice(1).map(({ distance }, index) => distance - frames[index].distance)
    // Sem contar a arrancada nem a chegada, quando ele sai do zero e volta a ele.
    const flying = speeds.slice(30, 220)
    expect(Math.max(...flying)).toBeGreaterThan(3 * Math.min(...flying))
  })

  it('o rastro vem sempre atrás do carro e acaba junto com ele', () => {
    const frames = driveLap()
    for (const { tail, distance } of frames) expect(tail).toBeLessThanOrEqual(distance)
    expect(frames.at(-1)!.tail).toBe(start + line.length)
  })

  it('o carro aponta para onde anda e não passa da linha branca', () => {
    const frames = driveLap()
    const axis = Array.from({ length: Math.round(course.length / 2) }, (_, index) =>
      courseAt(course, index * 2),
    )
    frames.slice(1).forEach(({ pose }, index) => {
      const corners = [1, -1].flatMap((end) =>
        [1, -1].map((side) => toTheRight(ahead(pose, (end * car) / 2), side * car * 0.205)),
      )
      for (const { x, y } of corners) {
        const away = Math.min(...axis.map((point) => Math.hypot(point.x - x, point.y - y)))
        expect(away).toBeLessThan(road / 2 + 3)
      }

      const { pose: before } = frames[index]
      const [dx, dy] = [pose.x - before.x, pose.y - before.y]
      if (Math.hypot(dx, dy) < 1) return
      const forward =
        (dx * Math.cos(pose.heading) + dy * Math.sin(pose.heading)) / Math.hypot(dx, dy)
      expect(forward).toBeGreaterThan(Math.cos((10 * Math.PI) / 180))
    })
  })

  /** Uma flechada a cada 50 ms da volta inteira, e a saída de cada lugar em que ele para. */
  const shots = driveShots()
  function driveShots() {
    const lap = createLap(line, start)
    lap.request()
    const all = []
    while (lap.running) {
      lap.advance(0.05)
      const distance = lap.distance()
      const from = poseAt(distance)
      const skid = createSkid(planOf(name), from, distance, lap.speed)
      all.push({ from, distance, skid, detour: createDetour(planOf(name), skid.rest, distance) })
    }
    return all
  }

  it('onde quer que leve a flechada, ele para inteiro no desenho e fora do asfalto', () => {
    const { width, height } = circuits[name]
    const axis = Array.from({ length: Math.round(course.length / 4) }, (_, index) =>
      courseAt(course, index * 4),
    )
    const crowd = grandstand(course, road).rows.flatMap(({ seats }) => seats)
    const nearest = (points: Point[], { x, y }: Point) =>
      Math.min(...points.map((point) => Math.hypot(point.x - x, point.y - y)))

    expect(shots.length).toBeGreaterThan(80)
    for (const { skid } of shots) {
      for (const corner of cornersOf(skid.rest, car)) {
        expect(Math.min(corner.x, width - corner.x)).toBeGreaterThan(4)
        expect(Math.min(corner.y, height - corner.y)).toBeGreaterThan(4)
        expect(nearest(axis, corner)).toBeGreaterThan(road / 2)
        expect(nearest(crowd, corner)).toBeGreaterThan(8)
      }
      // O texto e o botão ficam no miolo da pista; ele para sempre do lado de fora.
      const isInside = axis.reduce((inside, a, index) => {
        const b = axis[(index + 1) % axis.length]
        const crosses =
          a.y > skid.rest.y !== b.y > skid.rest.y &&
          skid.rest.x < ((b.x - a.x) * (skid.rest.y - a.y)) / (b.y - a.y) + a.x
        return crosses ? !inside : inside
      }, false)
      expect(isInside).toBe(false)
    }
  })

  it('a derrapagem começa e termina sem salto, girando para a direita', () => {
    for (const { from, skid } of shots) {
      expect(skid.at(0)).toEqual(from)
      const [end, later] = [skid.at(SKID_TIME), skid.at(SKID_TIME + 1)]
      expect(end).toEqual(later)
      expect(Math.hypot(end.x - skid.rest.x, end.y - skid.rest.y)).toBeLessThan(0.01)
      expect(end.heading - from.heading).toBeGreaterThan(Math.PI / 3)
    }
  })

  it('de onde quer que volte, ele termina estacionado na vaga da largada', () => {
    const box = poseAt(start)
    for (const { detour } of shots) {
      const lap = createLap(line, start)
      lap.rejoin(detour.start, detour.end)
      while (lap.running) lap.advance(0.1)
      // Mais um passo: até aqui, a posição lida fica entre o penúltimo e o último.
      lap.advance(0.1)
      const parked = lap.distance()
      expect(parked).toBeGreaterThanOrEqual(detour.end)
      expect(poseAt(parked).x).toBeCloseTo(box.x, 1)
      expect(poseAt(parked).y).toBeCloseTo(box.y, 1)
    }
  })

  it('a volta à pista sai de onde ele parou, de frente, e emenda na linha de corrida', () => {
    for (const { skid, detour } of shots) {
      const [first, last, onLine] = [
        detour.poseAt(detour.start),
        detour.poseAt(detour.end),
        poseAt(detour.end),
      ]
      for (const [a, b] of [
        [first, skid.rest],
        [last, onLine],
      ]) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(0.5)
        expect(Math.cos(a.heading - b.heading)).toBeGreaterThan(0.999)
      }
      // Nunca de lado nem de ré.
      for (let at = detour.start + 4; at < detour.end; at += 4) {
        const [before, now] = [detour.poseAt(at - 4), detour.poseAt(at)]
        const way = Math.atan2(now.y - before.y, now.x - before.x)
        expect(Math.cos(way - now.heading)).toBeGreaterThan(0.8)
      }
    }
  })
})
