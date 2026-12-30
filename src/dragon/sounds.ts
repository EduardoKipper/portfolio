import { getAudio } from '../lib/audio'
import type { Ending, Fight } from './fight'
import type { ClassId, Cue } from './types'

/*
 * Sons da luta, todos feitos na hora com osciladores e ruído: nenhum arquivo para baixar.
 * Cada som é uma receita de camadas; os tempos batem com as animações de scene.css.
 */

interface Kit {
  context: BaseAudioContext
  output: AudioNode
  /** Instante em que o som começa. */
  start: number
}

interface Shape {
  /** Segundos depois do começo do som. */
  at?: number
  length: number
  level: number
  /** Quanto leva para chegar ao volume cheio. */
  attack?: number
}

interface Tone extends Shape {
  /** Frequência no começo e no fim. */
  from: number
  to?: number
  wave?: OscillatorType
  /** Corta os agudos acima daqui. */
  lowpass?: number
  /** Tremor da garganta: vezes por segundo e quanto a frequência varia. */
  rattle?: [rate: number, depth: number]
}

interface Noise extends Shape {
  filter: BiquadFilterType
  from: number
  to?: number
  q?: number
}

const SILENCE = 0.0001

/** Sobe do zero e termina quase em zero: sem degraus no volume, sem estalos. */
function envelope({ context, output, start }: Kit, shape: Shape) {
  const { at = 0, length, level, attack = 0.005 } = shape
  const gain = context.createGain()
  const begin = start + at
  gain.gain.setValueAtTime(0, begin)
  gain.gain.linearRampToValueAtTime(level, begin + attack)
  gain.gain.exponentialRampToValueAtTime(SILENCE, begin + length)
  gain.connect(output)
  return { gain, begin, end: begin + length }
}

function tone(kit: Kit, { from, to = from, wave = 'sine', lowpass, rattle, ...shape }: Tone) {
  const { gain, begin, end } = envelope(kit, shape)
  const oscillator = kit.context.createOscillator()
  oscillator.type = wave
  oscillator.frequency.setValueAtTime(from, begin)
  oscillator.frequency.exponentialRampToValueAtTime(to, end)

  if (rattle) {
    const shake = kit.context.createOscillator()
    const depth = kit.context.createGain()
    shake.frequency.value = rattle[0]
    depth.gain.value = rattle[1]
    shake.connect(depth).connect(oscillator.frequency)
    shake.start(begin)
    shake.stop(end)
  }
  if (lowpass) {
    const filter = kit.context.createBiquadFilter()
    filter.frequency.value = lowpass
    oscillator.connect(filter).connect(gain)
  } else {
    oscillator.connect(gain)
  }
  oscillator.onended = () => gain.disconnect()
  oscillator.start(begin)
  oscillator.stop(end)
}

let hiss: AudioBuffer | null = null

/** Dois segundos de chiado, sorteados uma vez só. */
function getHiss({ context }: Kit) {
  if (hiss?.sampleRate === context.sampleRate) return hiss
  hiss = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
  const samples = hiss.getChannelData(0)
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1
  return hiss
}

function noise(kit: Kit, { filter: type, from, to = from, q = 0.8, ...shape }: Noise) {
  const { gain, begin, end } = envelope(kit, shape)
  const source = kit.context.createBufferSource()
  source.buffer = getHiss(kit)
  source.loop = true
  const filter = kit.context.createBiquadFilter()
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, begin)
  filter.frequency.exponentialRampToValueAtTime(to, end)
  source.connect(filter).connect(gain)
  source.onended = () => gain.disconnect()
  source.start(begin, Math.random())
  source.stop(end)
}

/** Voz do dragão: duas serras desafinadas que tremem, com um sopro por cima. */
function throat(kit: Kit, from: number, to: number, shape: Shape & { lowpass: number }) {
  const { lowpass, ...rest } = shape
  tone(kit, { ...rest, wave: 'sawtooth', from, to, lowpass, rattle: [27, from * 0.16] })
  tone(kit, {
    ...rest,
    wave: 'sawtooth',
    from: from * 1.52,
    to: to * 1.47,
    lowpass,
    rattle: [19, from * 0.2],
  })
  noise(kit, {
    ...rest,
    level: rest.level * 0.7,
    filter: 'bandpass',
    from: lowpass,
    to: lowpass * 0.5,
  })
}

/** Grito curto do dragão quando o golpe chega. */
const yelp = (kit: Kit, at: number) =>
  throat(kit, 210, 95, { at, length: 0.5, level: 0.16, attack: 0.03, lowpass: 1300 })

const thud = (kit: Kit, at: number, level: number) => {
  tone(kit, { at, length: 0.22, level, from: 170, to: 55 })
  noise(kit, { at, length: 0.09, level: level * 0.6, filter: 'lowpass', from: 900, to: 300 })
}

/** Parciais de metal batido: as razões não são inteiras, por isso soa como lâmina. */
const metal = (kit: Kit, at: number, base: number, level: number, length: number) =>
  [1, 1.51, 2.27, 3.13, 4.36].forEach((ratio, index) =>
    tone(kit, {
      at,
      length: length / (1 + index * 0.35),
      level: level / (1 + index * 0.6),
      attack: 0.002,
      from: base * ratio,
    }),
  )

const recipes = {
  // Dragão
  growl(kit) {
    throat(kit, 92, 66, { length: 1.3, level: 0.17, attack: 0.35, lowpass: 700 })
  },
  inhale(kit) {
    noise(kit, {
      length: 0.75,
      level: 0.29,
      attack: 0.5,
      filter: 'bandpass',
      from: 350,
      to: 1500,
      q: 1.4,
    })
  },
  fire(kit) {
    throat(kit, 135, 62, { length: 1.1, level: 0.2, attack: 0.08, lowpass: 1100 })
    noise(kit, {
      at: 0.08,
      length: 1.25,
      level: 0.34,
      attack: 0.16,
      filter: 'lowpass',
      from: 2600,
      to: 350,
    })
    // Estalos da chama
    for (let index = 0; index < 9; index += 1) {
      const at = 0.25 + index * 0.09 + Math.random() * 0.05
      noise(kit, { at, length: 0.035, level: 0.16, attack: 0.002, filter: 'highpass', from: 2400 })
    }
  },
  yawn(kit) {
    throat(kit, 120, 72, { at: 0.35, length: 1, level: 0.08, attack: 0.35, lowpass: 600 })
  },
  fall(kit) {
    throat(kit, 150, 58, { length: 0.9, level: 0.15, attack: 0.08, lowpass: 900 })
    thud(kit, 0.45, 0.45)
    thud(kit, 0.62, 0.22)
  },
  snore(kit) {
    for (const at of [0.3, 2.1]) {
      throat(kit, 78, 88, { at, length: 0.85, level: 0.09, attack: 0.45, lowpass: 520 })
      noise(kit, {
        at: at + 0.9,
        length: 0.7,
        level: 0.05,
        attack: 0.2,
        filter: 'bandpass',
        from: 1100,
        to: 500,
      })
    }
  },

  // Guerreiro
  parry(kit) {
    metal(kit, 0, 940, 0.32, 0.7)
    noise(kit, { length: 0.05, level: 0.25, attack: 0.001, filter: 'highpass', from: 2500 })
    thud(kit, 0, 0.2)
  },
  slash(kit) {
    noise(kit, {
      at: 0.08,
      length: 0.2,
      level: 0.3,
      attack: 0.07,
      filter: 'bandpass',
      from: 900,
      to: 4200,
      q: 1.2,
    })
    metal(kit, 0.16, 1480, 0.07, 0.4)
    thud(kit, 0.18, 0.28)
    yelp(kit, 0.22)
  },

  // Arqueiro
  draw(kit) {
    // A corda esticando: rangidos curtos, cada vez mais juntos e mais agudos
    for (let index = 0; index < 8; index += 1) {
      const at = 0.42 * (1 - (1 - index / 8) ** 1.6)
      tone(kit, {
        at,
        length: 0.05,
        level: 0.12,
        wave: 'sawtooth',
        from: 190 + index * 22,
        lowpass: 1400,
      })
    }
  },
  release(kit) {
    tone(kit, {
      length: 0.32,
      level: 0.53,
      attack: 0.002,
      wave: 'triangle',
      from: 210,
      to: 128,
      rattle: [38, 14],
    })
    noise(kit, {
      at: 0.02,
      length: 0.28,
      level: 0.44,
      attack: 0.04,
      filter: 'bandpass',
      from: 3600,
      to: 1300,
      q: 1.6,
    })
  },
  arrowHit(kit) {
    thud(kit, 0.3, 0.38)
    // A haste ainda vibra depois de entrar
    tone(kit, {
      at: 0.31,
      length: 0.3,
      level: 0.1,
      wave: 'triangle',
      from: 320,
      to: 290,
      rattle: [24, 30],
    })
    yelp(kit, 0.35)
  },

  // Feiticeiro
  runeFire(kit) {
    tone(kit, { length: 0.4, level: 0.33, wave: 'triangle', from: 262 })
    noise(kit, { length: 0.35, level: 0.26, attack: 0.05, filter: 'lowpass', from: 1500, to: 400 })
  },
  runeIce(kit) {
    tone(kit, { length: 0.5, level: 0.2, from: 784 })
    tone(kit, { at: 0.04, length: 0.45, level: 0.12, from: 2360 })
    tone(kit, { at: 0.09, length: 0.4, level: 0.08, from: 3530 })
  },
  runeBolt(kit) {
    tone(kit, {
      length: 0.28,
      level: 0.22,
      wave: 'square',
      from: 523,
      lowpass: 2600,
      rattle: [55, 90],
    })
    noise(kit, { length: 0.07, level: 0.35, attack: 0.001, filter: 'highpass', from: 3000 })
  },
  runeShadow(kit) {
    tone(kit, { length: 0.45, level: 0.28, attack: 0.05, wave: 'triangle', from: 196, to: 175 })
    tone(kit, { length: 0.45, level: 0.14, attack: 0.05, wave: 'triangle', from: 207, to: 185 })
  },
  fizzle(kit) {
    tone(kit, { length: 0.35, level: 0.28, wave: 'triangle', from: 300, to: 90 })
    noise(kit, { length: 0.4, level: 0.32, attack: 0.02, filter: 'bandpass', from: 2800, to: 500 })
  },
  bolts(kit) {
    for (const at of [0.14, 0.22, 0.3]) {
      tone(kit, {
        at,
        length: 0.2,
        level: 0.06,
        wave: 'sawtooth',
        from: 1500 + at * 1500,
        to: 240,
        lowpass: 3200,
      })
      noise(kit, { at, length: 0.14, level: 0.06, filter: 'highpass', from: 2200 })
    }
    thud(kit, 0.42, 0.28)
    yelp(kit, 0.46)
  },
} satisfies Record<string, (kit: Kit) => void>

export type SoundName = keyof typeof recipes
export const SOUND_NAMES = Object.keys(recipes) as SoundName[]

/** Na ordem das pedras: fogo, gelo, raio e sombra. */
export const RUNE_SOUNDS: SoundName[] = ['runeFire', 'runeIce', 'runeBolt', 'runeShadow']

export const renderSound = (name: SoundName, kit: Kit) => recipes[name](kit)

/** O que soa quando um desafio avisa uma mudança de pose. */
export function cueSound(hero: ClassId, cue: Cue): SoundName | null {
  if (cue.dragon === 'inhale') return 'inhale'
  if (cue.hero === 'block') return 'parry'
  if (hero === 'archer' && cue.hero === 'ready') return 'draw'
  if (hero === 'archer' && cue.hero === 'attack') return 'release'
  return null
}

const HITS: Record<ClassId, SoundName> = {
  warrior: 'slash',
  archer: 'arrowHit',
  sorcerer: 'bolts',
  // O bardo já toca as próprias notas: aqui só o bocejo.
  bard: 'yawn',
}

/** O que soa entre um desafio e outro, e no fim da luta. */
export function turnSound(
  hero: ClassId,
  turn: Fight['turn'],
  ending: Ending | null,
): SoundName | null {
  if (turn === 'hit') return HITS[hero]
  if (turn === 'hurt') return 'fire'
  if (ending) return ending === 'beaten' ? 'fall' : 'snore'
  return null
}

const VOLUME = 0.8
const FADE = 0.06
/** Um som liberado depois disto já perdeu a hora. */
const TOO_LATE = 250

const CHOICE = 'dragon-sound'

/** A escolha vale também na próxima luta. Sem acesso ao armazenamento, vale até fechar a página. */
let muted: boolean | null = null

export function isMuted() {
  if (muted === null) {
    try {
      muted = localStorage.getItem(CHOICE) === 'off'
    } catch {
      muted = false
    }
  }
  return muted
}

export function setMuted(next: boolean) {
  muted = next
  if (next) stopSounds()
  try {
    if (next) localStorage.setItem(CHOICE, 'off')
    else localStorage.removeItem(CHOICE)
  } catch {
    // Navegação privada ou armazenamento bloqueado.
  }
}

/** Tudo que está soando passa por aqui, para poder parar junto. */
let bus: GainNode | null = null

export function playSound(name: SoundName | null) {
  const audio = name && !isMuted() && getAudio()
  if (!audio) return
  const { context, output } = audio

  const play = () => {
    if (!bus) {
      bus = context.createGain()
      bus.gain.value = VOLUME
      bus.connect(output)
    }
    renderSound(name, { context, output: bus, start: context.currentTime })
  }
  if (context.state === 'running') {
    play()
    return
  }
  const asked = performance.now()
  context.resume().then(
    () => {
      if (!isMuted() && performance.now() - asked < TOO_LATE) play()
    },
    // Sem permissão de áudio a luta segue só no visual.
    () => {},
  )
}

export function stopSounds() {
  const audio = bus && getAudio()
  if (!bus || !audio) return
  const last = bus
  bus = null
  last.gain.setTargetAtTime(0, audio.context.currentTime, FADE / 3)
  window.setTimeout(() => last.disconnect(), FADE * 4000)
}
