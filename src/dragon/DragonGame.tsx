import { useCallback, useEffect, useId, useReducer, useRef, useState } from 'react'
import { PencilIcon } from '../components/PencilIcon'
import { format } from '../i18n/content'
import type { Locale } from '../i18n/locales'
import { wakeAudio } from '../lib/audio'
import '../sections/story/pencil.css'
import { challenges } from './challenges'
import { dragon as dragonFigure } from './dragonFigure'
import { endingOf, fightReducer, HEARTS, levelOf, newFight, SCALES, type Ending } from './fight'
import { FigureView } from './FigureView'
import { heroes } from './heroes'
import { Hud } from './Hud'
import { Scene } from './Scene'
import { cueSound, isMuted, playSound, setMuted, stopSounds, turnSound } from './sounds'
import { texts, type GameTexts } from './texts'
import { CLASSES, type ClassId, type Cue, type DragonPose, type Effect, type Stage } from './types'
import './dragonGame.css'

/** Quanto dura o golpe entre um desafio e outro: dá para ler a frase da rodada. */
const BLOW_MS = 1500
/** O dragão ainda dorme quando a tela abre. */
const WAKE_MS = 900

const EFFECTS: Record<ClassId, Effect> = {
  warrior: 'slash',
  archer: 'arrow',
  sorcerer: 'bolt',
  bard: 'song',
}

const prefersCalm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

interface DragonGameProps {
  locale: Locale
  onClose: () => void
  /** A frase nova do rodapé, depois da luta. */
  onEnd: (footer: string) => void
}

/** O dragão do rodapé: escolher uma classe, lutar por uns trinta segundos e sair quando quiser. */
export function DragonGame({ locale, onClose, onEnd }: DragonGameProps) {
  const text = texts[locale]
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [hero, setHero] = useState<ClassId | null>(null)
  /** Uma luta nova com a mesma classe. */
  const [match, setMatch] = useState(0)
  const [silent, setSilent] = useState(isMuted)

  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [])

  return (
    <dialog ref={dialog} className="dragon-game" aria-labelledby={titleId} onClose={onClose}>
      {hero ? (
        <Battle
          key={match}
          hero={hero}
          text={text}
          titleId={titleId}
          onEnding={(ending) => onEnd(text.footer[ending])}
          onAgain={() => setMatch((count) => count + 1)}
          onOtherClass={() => setHero(null)}
          onLeave={() => dialog.current?.close()}
        />
      ) : (
        <Choice text={text} titleId={titleId} onChoose={setHero} />
      )}
      <button type="button" className="dragon-game__leave" onClick={() => dialog.current?.close()}>
        {text.leave}
      </button>
      <button
        type="button"
        className="dragon-game__leave dragon-game__sound"
        onClick={() => {
          setMuted(!silent)
          setSilent(!silent)
        }}
      >
        <PencilIcon name={silent ? 'mute' : 'sound'} />
        {silent ? text.unmute : text.mute}
      </button>
    </dialog>
  )
}

interface ChoiceProps {
  text: GameTexts
  titleId: string
  onChoose: (hero: ClassId) => void
}

function Choice({ text, titleId, onChoose }: ChoiceProps) {
  const [awake, setAwake] = useState(prefersCalm)
  const [pointed, setPointed] = useState<ClassId | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAwake(true)
      playSound('growl')
    }, WAKE_MS)
    return () => {
      window.clearTimeout(timer)
      stopSounds()
    }
  }, [])

  return (
    <div className="dragon-choice">
      <div className="dragon-choice__opening">
        <div>
          <h2 id={titleId} className="dragon-game__title">
            {text.title}
          </h2>
          <p className="dragon-choice__intro">{text.intro}</p>
        </div>
        <svg
          className="dragon-choice__dragon pencil"
          viewBox="0 0 640 520"
          aria-hidden="true"
          focusable="false"
        >
          <FigureView figure={dragonFigure} pose={awake ? 'idle' : 'asleep'} />
        </svg>
      </div>
      <p className="dragon-choice__label">{text.choose}</p>
      <ul className="dragon-choice__classes">
        {CLASSES.map((id) => (
          <li key={id}>
            <button
              type="button"
              className="class-card"
              onClick={() => {
                wakeAudio()
                onChoose(id)
              }}
              onPointerEnter={() => setPointed(id)}
              onPointerLeave={() => setPointed(null)}
              onFocus={() => setPointed(id)}
              onBlur={() => setPointed(null)}
            >
              <svg
                className="class-card__hero pencil"
                viewBox="-95 -185 210 195"
                aria-hidden="true"
                focusable="false"
              >
                <FigureView figure={heroes[id]} pose={pointed === id ? 'ready' : 'idle'} />
              </svg>
              <span className="class-card__name">{text.classes[id].name}</span>
              <span className="class-card__about">{text.classes[id].about}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

interface BattleProps {
  hero: ClassId
  text: GameTexts
  titleId: string
  onEnding: (ending: Ending) => void
  onAgain: () => void
  onOtherClass: () => void
  onLeave: () => void
}

function Battle({ hero, text, titleId, onEnding, onAgain, onOtherClass, onLeave }: BattleProps) {
  const [fight, dispatch] = useReducer(fightReducer, undefined, newFight)
  const [cue, setCue] = useState<Cue>({})
  const [stage, setStage] = useState<Stage | null>(null)
  const [calm] = useState(prefersCalm)
  const onCue = useCallback(
    (next: Cue) => {
      setCue((last) => ({ ...last, ...next }))
      playSound(cueSound(hero, next))
    },
    [hero],
  )

  const words = text.classes[hero]
  const ending = endingOf(fight, hero)
  const { turn, last } = fight
  const Challenge = challenges[hero]

  useEffect(() => {
    if (turn !== 'hit' && turn !== 'hurt') return
    const timer = window.setTimeout(() => {
      setCue({})
      dispatch({ type: 'next' })
    }, BLOW_MS)
    return () => window.clearTimeout(timer)
  }, [turn])

  useEffect(() => playSound(turnSound(hero, turn, ending)), [hero, turn, ending])
  // Sair no meio de um rugido corta o rugido.
  useEffect(() => stopSounds, [])

  useEffect(() => {
    if (ending) onEnding(ending)
    // A luta termina uma vez; quem ouve pode mudar a cada render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ending])

  const landed = SCALES - fight.scales
  const news =
    turn === 'hit'
      ? words.hits[last?.power === 2 ? 0 : Math.min(landed, SCALES) - 1]
      : turn === 'hurt'
        ? (words.misses[last?.reason ?? 'miss'] ?? words.misses.miss)
        : ''

  const poses = posesFor(hero, turn, ending, cue)
  const over = ending && (ending === 'lost' ? text.lost : words.won)

  return (
    <div className="dragon-battle" data-hero={hero}>
      <Hud
        hearts={fight.hearts}
        scales={fight.scales}
        hero={words.name}
        dragon={text.dragon}
        heroLabel={`${words.name}: ${format(text.hearts, { left: fight.hearts, total: HEARTS })}`}
        dragonLabel={`${text.dragon}: ${format(text.scales, { left: fight.scales, total: SCALES })}`}
      />
      <Scene
        hero={hero}
        dragon={poses.dragon}
        pose={poses.hero}
        effect={turn === 'hit' ? EFFECTS[hero] : turn === 'hurt' ? 'fire' : null}
        beat={fight.round}
        onStage={setStage}
      />
      <div className="dragon-battle__panel">
        <p className="dragon-battle__news" role="status">
          {news}
        </p>
        {turn === 'challenge' && (
          <Challenge
            key={fight.round}
            level={levelOf(fight)}
            labels={words.labels}
            hint={(calm && words.calmHint) || words.hint}
            stage={stage}
            calm={calm}
            onCue={onCue}
            onDone={(result) => dispatch({ type: 'answer', result })}
          />
        )}
        {over && (
          <div className="dragon-battle__end">
            <h2 id={titleId} className="dragon-game__title">
              {over.title}
            </h2>
            <p>{over.text}</p>
            <div className="dragon-battle__actions">
              <button type="button" className="button button--primary" autoFocus onClick={onAgain}>
                {text.again}
              </button>
              <button type="button" className="button" onClick={onOtherClass}>
                {text.otherClass}
              </button>
              <button type="button" className="button" onClick={onLeave}>
                {text.back}
              </button>
            </div>
          </div>
        )}
      </div>
      {!over && (
        <h2 id={titleId} className="visually-hidden">
          {words.name} × {text.dragon}
        </h2>
      )}
    </div>
  )
}

/** Durante o desafio quem manda é ele; no golpe e no fim, a luta. */
function posesFor(
  hero: ClassId,
  turn: 'challenge' | 'hit' | 'hurt' | 'over',
  ending: Ending | null,
  cue: Cue,
): Required<Cue> {
  if (ending === 'lost') return { dragon: 'asleep', hero: 'down' }
  if (ending) return { dragon: ending === 'slept' ? 'asleep' : 'beaten', hero: 'cheer' }
  if (turn === 'hit') return { dragon: hero === 'bard' ? 'drowsy' : 'hit', hero: 'attack' }
  if (turn === 'hurt') return { dragon: 'fire' as DragonPose, hero: 'hurt' }
  return { dragon: cue.dragon ?? 'idle', hero: cue.hero ?? 'idle' }
}
