import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router'
import type { LayoutContext } from '../app/layoutContext'
import { LinkIcon } from '../components/icons'
import { PaperCut } from '../components/PaperCut'
import { PencilIcon } from '../components/PencilIcon'
import { ProjectKeys } from '../components/ProjectKeys'
import type { HomeContent } from '../content/schema'
import { useContent } from '../i18n/LocaleContext'
import { assetUrl } from '../lib/assetUrl'
import { resumeUrl } from '../lib/resumeUrl'
import { useShortcutLabel } from '../lib/shortcut'
import { techIcon } from '../lib/techIcons'
import { buildNameTypingScript } from './typingScript'
import './Hero.css'

/** "done" é o instante em que a digitação acaba; "ready" é o nome já pronto, sem abertura. */
type TypingPhase = 'pending' | 'typing' | 'done' | 'ready'

// A digitação roda uma vez por visita: voltar à página ou trocar de idioma mostra o nome pronto.
let hasTyped = false

/**
 * Digita o nome com um erro proposital que é apagado e corrigido.
 * O HTML pré-renderizado e a hidratação usam o nome completo (fase "pending"); a animação só
 * começa no navegador. Sem movimento (prefers-reduced-motion) o nome aparece pronto.
 */
function useNameTyping(name: string) {
  const [state, setState] = useState<{ text: string; phase: TypingPhase }>(() => ({
    text: name,
    phase: hasTyped ? 'ready' : 'pending',
  }))

  useEffect(() => {
    const reduceMotion =
      typeof window.matchMedia !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Sem movimento, o nome completo da fase "pending" já é o estado final (ver Hero.css).
    if (hasTyped || reduceMotion) return

    const { frames, duration } = buildNameTypingScript(name)
    const clear = window.setTimeout(() => setState({ text: '', phase: 'typing' }), 0)
    const timers = frames.map((frame) =>
      window.setTimeout(() => setState({ text: frame.text, phase: 'typing' }), frame.at),
    )
    timers.push(
      clear,
      window.setTimeout(() => {
        hasTyped = true
        setState({ text: name, phase: 'done' })
      }, duration),
    )
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [name])

  return state
}

/**
 * Vaivém da mão num quadrado de 1000, de um canto ao outro do retrato: linhas paralelas na
 * inclinação da hachura, que passam um pouco da borda.
 */
const HAND_PATH = Array.from({ length: 21 }, (_, index) => {
  const sum = index * 100
  const high = Math.min(sum + 90, 1090)
  const low = sum - high
  return index % 2 ? `${low} ${high} ${high} ${low}` : `${high} ${low} ${low} ${high}`
}).join(' ')

/**
 * Retrato que aparece como se fosse riscado: a imagem já está lá, coberta por papel, e cada volta
 * da mão tira uma faixa. Sem movimento a cobertura nem é exibida (Hero.css).
 */
function Portrait({ photo }: { photo: NonNullable<HomeContent['hero']['photo']> }) {
  return (
    <div className="hero__portrait">
      <PaperCut cut="disc" className="hero__paper" />
      <img
        src={assetUrl(photo.src)}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        fetchPriority="high"
      />
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <polyline points={HAND_PATH} pathLength={1} />
      </svg>
    </div>
  )
}

/** Uma palavra do nome por linha, com o cursor depois da última letra digitada. */
function NameWords({ text, caret = false }: { text: string; caret?: boolean }) {
  const words = text.split(' ')
  return words.map((word, index) => (
    <span key={index} className="hero__word">
      {word}
      {caret && index === words.length - 1 && <span className="hero__caret" />}
    </span>
  ))
}

/**
 * Capa: retrato a lápis e apresentação em cima, projetos embaixo. O teclado na base cabe na primeira tela,
 * para o recrutador ver o que já foi feito antes de rolar.
 */
export function Hero() {
  const { site, home } = useContent()
  const { openPalette } = useOutletContext<LayoutContext>()
  const { hero, contact } = home
  const { terminal } = hero
  const name = site.brand.name
  const typing = useNameTyping(name)
  const shortcut = useShortcutLabel()

  return (
    <section id="inicio" className="hero" aria-labelledby="inicio-titulo" data-phase={typing.phase}>
      <div className="hero__scene">
        {hero.photo && <Portrait photo={hero.photo} />}

        <div className="container hero__main">
          <p className="hero__prompt" aria-hidden="true" translate="no">
            {terminal.prompt}
          </p>

          <h1 id="inicio-titulo" className="hero__name">
            <span className="visually-hidden">
              {name}, {hero.role}
            </span>
            <span className="hero__name-stack" aria-hidden="true">
              {/* Camada invisível com o nome inteiro: reserva o espaço e evita saltos. */}
              <span className="hero__name-ghost">
                <NameWords text={name} />
              </span>
              <span className="hero__name-typed">
                <NameWords text={typing.text} caret />
              </span>
            </span>
          </h1>

          <p className="hero__role" aria-hidden="true">
            {hero.role}
          </p>
          <p className="hero__summary">{hero.summary}</p>

          <div className="hero__actions">
            <a
              href={resumeUrl(site)}
              className="button button--primary button--large"
              download={site.resume.fileName}
            >
              <PencilIcon name="download" />
              {site.resume.label}
            </a>
            <ul className="hero__links">
              {contact.links.map((link) => (
                <li key={link.url}>
                  <a
                    className="sketch-icon"
                    href={link.url}
                    aria-label={link.label}
                    title={link.label}
                  >
                    <LinkIcon url={link.url} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* No celular a faixa desce para depois das teclas (Hero.css), sem o campo de busca. */}
      <div className="container hero__strip">
        <dl className="hero__facts">
          <div className="hero__fact">
            <dt className="visually-hidden">{terminal.locationKey}</dt>
            <dd>{hero.location}</dd>
          </div>
          <div className="hero__fact">
            <dt className="visually-hidden">{terminal.stackKey}</dt>
            <dd translate="no">
              <ul className="hero__stack" aria-label={hero.stackLabel}>
                {hero.stack.map((item) => {
                  const Icon = techIcon(item)
                  return (
                    <li key={item}>
                      {Icon && (
                        <Icon
                          className="sketch-icon"
                          size="1.375rem"
                          aria-hidden
                          focusable={false}
                        />
                      )}
                      {item}
                    </li>
                  )
                })}
              </ul>
            </dd>
          </div>
        </dl>
        <button type="button" className="hero__command" onClick={openPalette}>
          {site.palette.placeholder}
          <kbd className="key">{shortcut}</kbd>
        </button>
      </div>

      <ProjectKeys />
    </section>
  )
}
