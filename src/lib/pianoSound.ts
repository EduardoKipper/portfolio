/*
 * Som do piano da seção "Fora do código": piano elétrico suave feito só com osciladores.
 */

import { getAudio } from './audio'

/** Harmônicos do timbre: os agudos somem antes, como num piano elétrico de verdade. */
const partials = [
  { ratio: 1, level: 1, decay: 1.5 },
  { ratio: 2, level: 0.28, decay: 0.8 },
  { ratio: 4, level: 0.07, decay: 0.25 },
]

const attack = 0.005
const noteLevel = 0.16
const silence = 0.0001

/** Última nota pedida enquanto o navegador ainda não liberou o áudio. */
let pendingNote: number | null = null

function startVoice(audio: AudioContext, destination: AudioNode, midi: number) {
  const start = audio.currentTime
  const frequency = 440 * 2 ** ((midi - 69) / 12)

  for (const { ratio, level, decay } of partials) {
    const oscillator = audio.createOscillator()
    const envelope = audio.createGain()
    oscillator.frequency.value = frequency * ratio

    // Sobe do zero e termina quase em zero: sem degraus no volume, sem estalos.
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(noteLevel * level, start + attack)
    envelope.gain.exponentialRampToValueAtTime(silence, start + attack + decay)

    oscillator.connect(envelope).connect(destination)
    oscillator.onended = () => envelope.disconnect()
    oscillator.start(start)
    oscillator.stop(start + attack + decay + 0.02)
  }
}

/**
 * Pede a liberação do áudio. No celular o navegador só libera ao soltar o dedo, então o piano
 * chama esta função também nesse momento; a nota pendente toca assim que o som é liberado.
 */
export function unlockSound() {
  // Sem nota pedida não há o que liberar, e o contexto não precisa nascer.
  if (pendingNote === null) return
  const audio = getAudio()
  if (!audio || audio.context.state === 'running') return

  audio.context.resume().then(
    () => {
      if (pendingNote === null) return
      const note = pendingNote
      pendingNote = null
      startVoice(audio.context, audio.output, note)
    },
    // Sem permissão de áudio o piano segue funcionando só no visual.
    () => {},
  )
}

/** Toca uma nota (número MIDI; 60 é o C4). Sem suporte a WebAudio, não faz nada. */
export function playNote(midi: number) {
  const audio = getAudio()
  if (!audio) return

  if (audio.context.state === 'running') {
    startVoice(audio.context, audio.output, midi)
    return
  }
  pendingNote = midi
  unlockSound()
}
