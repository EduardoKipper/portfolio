import type { Locale } from '../i18n/locales'
import type { Ending } from './fight'
import type { ChallengeResult, ClassId } from './types'

type Reason = NonNullable<ChallengeResult['reason']>

interface ClassTexts {
  name: string
  /** O jeito da classe, no cartão de escolha. */
  about: string
  hint: string
  /** Com movimento reduzido o sinal é outro: aparece no lugar, em vez de se mover. */
  calmHint?: string
  /** Um nome por tecla. */
  labels: string[]
  /** Uma fala por rodada vencida. */
  hits: [string, string, string, string]
  misses: Partial<Record<Reason, string>> & { miss: string }
  won: { title: string; text: string }
}

export interface GameTexts {
  title: string
  intro: string
  choose: string
  dragon: string
  /** {left} e {total} */
  hearts: string
  scales: string
  leave: string
  /** O que o botão de som faz agora. */
  mute: string
  unmute: string
  again: string
  otherClass: string
  back: string
  lost: { title: string; text: string }
  classes: Record<ClassId, ClassTexts>
  /** A frase do rodapé depois da luta. */
  footer: Record<Ending, string>
}

export const texts: Record<Locale, GameTexts> = {
  pt: {
    title: 'O dragão ouviu.',
    intro: 'Você clicou em “Ainda”. Agora alguém precisa resolver isso.',
    choose: 'Escolha sua classe',
    dragon: 'Dragão do rodapé',
    hearts: '{left} de {total} corações',
    scales: '{left} de {total} escamas',
    leave: 'Sair de fininho',
    mute: 'Desligar o som',
    unmute: 'Ligar o som',
    again: 'Jogar de novo',
    otherClass: 'Trocar de classe',
    back: 'Voltar ao site',
    lost: { title: 'Você virou carvão.', text: 'Pelo menos dá para desenhar.' },
    classes: {
      warrior: {
        name: 'Guerreiro',
        about: 'Escudo na hora certa, espada logo depois.',
        hint: 'Apare quando os dois anéis se encontrarem.',
        calmHint: 'Apare quando o “!” aparecer.',
        labels: ['Aparar'],
        hits: [
          'Aparou! A espada entrou logo depois.',
          'Aparou de novo. Agora ele está levando a sério.',
          'Nem a finta enganou você.',
          'Aparou o último golpe.',
        ],
        misses: {
          early: 'Cedo demais. O escudo já tinha baixado.',
          late: 'Tarde demais. O escudo esquentou bastante.',
          miss: 'O escudo ficou do lado errado.',
        },
        won: {
          title: 'O dragão pediu tempo.',
          text: 'Deitou em cima das caixas e não quer mais conversa.',
        },
      },
      archer: {
        name: 'Arqueiro',
        about: 'O primeiro tiro é furtivo e vale por dois.',
        hint: 'Solte quando a mira passar pela escama que falta.',
        calmHint: 'Solte quando a mira aparecer na escama que falta.',
        labels: ['Soltar a flecha'],
        hits: [
          'Ataque furtivo! Valeu por dois.',
          'Bem na escama que falta.',
          'De novo no mesmo lugar.',
          'A última flecha também entrou.',
        ],
        misses: {
          late: 'Demorou. Agora ele sabe onde você está.',
          miss: 'Essa flecha foi parar no cabeçalho.',
        },
        won: {
          title: 'O dragão se rendeu.',
          text: 'Até agora ele não sabe de onde vieram as flechas.',
        },
      },
      sorcerer: {
        name: 'Feiticeiro',
        about: 'Repete as runas antes que o fogo chegue.',
        hint: 'Veja a ordem em que as runas acendem e repita.',
        labels: ['Fogo', 'Gelo', 'Raio', 'Sombra'],
        hits: [
          'O arco espectral apareceu e já atirou.',
          'Runas certas, na ordem certa.',
          'O livro virou a página sozinho.',
          'Feitiço completo.',
        ],
        misses: {
          late: 'O pavio acabou antes do feitiço.',
          miss: 'Runa trocada. Saiu só fumaça.',
        },
        won: {
          title: 'Acabou o fogo do dragão.',
          text: 'O livro jura que volta em alguns turnos.',
        },
      },
      bard: {
        name: 'Bardo',
        about: 'Toca uma canção de ninar. Ninguém sai ferido.',
        hint: 'Toque a tecla da trilha quando a nota chegar no traço.',
        calmHint: 'Toque a tecla que ficar laranja.',
        labels: ['Grave', 'Média', 'Aguda', 'A mais aguda'],
        hits: [
          'Ele piscou bem devagar.',
          'A cauda parou de balançar.',
          'Um bocejo. Cuidado com o bafo.',
          'Os olhos fecharam.',
        ],
        misses: { miss: 'Desafinou. Ele perdeu o sono e a paciência.' },
        won: {
          title: 'O dragão dormiu.',
          text: 'Nenhum dragão foi ferido. O rodapé continua dizendo a verdade.',
        },
      },
    },
    footer: {
      slept: 'Nenhum dragão foi ferido na criação deste site. Um dormiu.',
      beaten: 'Um dragão foi ferido na criação deste site. Ele passa bem.',
      lost: 'Um visitante virou carvão na criação deste site. O dragão passa bem.',
    },
  },
  en: {
    title: 'The dragon heard you.',
    intro: 'You clicked “Yet”. Now someone has to deal with it.',
    choose: 'Choose your class',
    dragon: 'Footer dragon',
    hearts: '{left} of {total} hearts',
    scales: '{left} of {total} scales',
    leave: 'Tiptoe out',
    mute: 'Turn sound off',
    unmute: 'Turn sound on',
    again: 'Play again',
    otherClass: 'Change class',
    back: 'Back to the site',
    lost: { title: 'You are charcoal now.', text: 'At least you can draw with it.' },
    classes: {
      warrior: {
        name: 'Warrior',
        about: 'Shield at the right moment, sword right after.',
        hint: 'Parry when the two rings meet.',
        calmHint: 'Parry when the “!” appears.',
        labels: ['Parry'],
        hits: [
          'Parried! The sword went in right after.',
          'Parried again. Now it is taking you seriously.',
          'Not even the feint fooled you.',
          'You parried the last blow.',
        ],
        misses: {
          early: 'Too soon. The shield was already down.',
          late: 'Too late. The shield got quite warm.',
          miss: 'The shield was on the wrong side.',
        },
        won: {
          title: 'The dragon called a time-out.',
          text: 'It lay down on its boxes and will not discuss it further.',
        },
      },
      archer: {
        name: 'Archer',
        about: 'The first shot is a sneak attack and counts twice.',
        hint: 'Release when the sight crosses the missing scale.',
        calmHint: 'Release when the sight shows up on the missing scale.',
        labels: ['Release the arrow'],
        hits: [
          'Sneak attack! It counted twice.',
          'Right on the missing scale.',
          'Same spot again.',
          'The last arrow went in too.',
        ],
        misses: {
          late: 'Too slow. Now it knows where you are.',
          miss: 'That arrow ended up in the header.',
        },
        won: {
          title: 'The dragon gave up.',
          text: 'It still has no idea where the arrows came from.',
        },
      },
      sorcerer: {
        name: 'Sorcerer',
        about: 'Repeats the runes before the fire arrives.',
        hint: 'Watch the order the runes light up, then repeat it.',
        labels: ['Fire', 'Ice', 'Lightning', 'Shadow'],
        hits: [
          'The spectral bow appeared and fired at once.',
          'Right runes, right order.',
          'The book turned its own page.',
          'Spell complete.',
        ],
        misses: {
          late: 'The fuse ran out before the spell.',
          miss: 'Wrong rune. All you got was smoke.',
        },
        won: {
          title: 'The dragon ran out of fire.',
          text: 'The book swears it comes back in a few turns.',
        },
      },
      bard: {
        name: 'Bard',
        about: 'Plays a lullaby. Nobody gets hurt.',
        hint: 'Press the key of the track when the note reaches the line.',
        calmHint: 'Press the key that turns orange.',
        labels: ['Low', 'Middle', 'High', 'Highest'],
        hits: [
          'It blinked very slowly.',
          'The tail stopped swinging.',
          'A yawn. Mind the breath.',
          'Its eyes closed.',
        ],
        misses: { miss: 'Out of tune. It lost its sleep and its patience.' },
        won: {
          title: 'The dragon fell asleep.',
          text: 'No dragons were harmed. The footer is still telling the truth.',
        },
      },
    },
    footer: {
      slept: 'No dragons were harmed in the making of this site. One fell asleep.',
      beaten: 'One dragon was harmed in the making of this site. It is fine.',
      lost: 'One visitor became charcoal in the making of this site. The dragon is fine.',
    },
  },
}
