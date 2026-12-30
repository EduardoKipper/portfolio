/*
 * Saída de som do site, a mesma para o piano e para o dragão.
 * O AudioContext nasce na primeira ação do visitante; antes disso nada é criado nem toca.
 */

export interface AudioOut {
  context: AudioContext
  output: AudioNode
}

let audio: AudioOut | null = null

/** Nulo quando o navegador não tem WebAudio: o site segue só no visual. */
export function getAudio(): AudioOut | null {
  if (audio) return audio
  if (typeof AudioContext === 'undefined') return null

  try {
    const context = new AudioContext({ latencyHint: 'interactive' })
    // O compressor segura o volume quando muitos sons se juntam (acordes, glissando, golpes).
    const output = context.createDynamicsCompressor()
    output.threshold.value = -20
    output.ratio.value = 6
    output.connect(context.destination)
    audio = { context, output }
  } catch {
    return null
  }
  return audio
}

/** Para chamar dentro de um clique: libera o som antes de algo que só vai tocar depois. */
export function wakeAudio() {
  const context = getAudio()?.context
  if (context && context.state !== 'running') context.resume().catch(() => {})
}
