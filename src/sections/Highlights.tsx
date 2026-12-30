import { Fragment, useMemo } from 'react'
import { Link } from 'react-router'
import { PencilIcon } from '../components/PencilIcon'
import { useContent, useLocale } from '../i18n/LocaleContext'
import { projectPath } from '../i18n/locales'
import { isAboutPeople, numericAmount, splitValue } from '../lib/resultValue'
import { ProductionLine, type Station } from './ProductionLine'
import './Highlights.css'

/** Mais itens do que isso virariam pontinhos ilegíveis no desenho; o número em texto não muda. */
const MAX_PIECES = 25

/** Peças de um resultado sem número, como "Retorno financeiro": só preenche o desenho. */
const DEFAULT_PIECES = 12
/** Mesas de uma equipe sem número: três por andar. */
const DEFAULT_DESKS = 6

/** Pessoas viram mesas; os outros resultados alternam entre máquina e pilha. */
function stationsFor(values: string[]): Station[] {
  let others = 0
  return values.map((value) => {
    const team = isAboutPeople(value)
    const fallback = team ? DEFAULT_DESKS : DEFAULT_PIECES
    const amount = Math.min(Math.max(Math.round(numericAmount(value) ?? fallback), 1), MAX_PIECES)
    if (team) return { kind: 'team', amount }
    others += 1
    return { kind: others % 2 === 1 ? 'machine' : 'stack', amount }
  })
}

/** Nome do projeto com a seta presa à última palavra, para não ficar longe quando ele quebra. */
function LinkText({ text }: { text: string }) {
  const words = text.split(' ')
  const last = words.pop()
  return (
    <>
      {words.length > 0 && `${words.join(' ')} `}
      <span className="line__link-end">
        {last}
        <PencilIcon name="arrow-right" />
      </span>
    </>
  )
}

interface HighlightsProps {
  /** Estação em cena; nula na versão parada, com todos os resultados à vista. */
  active: number | null
  /** Leva à estação, para quem chega ao link dela pelo teclado. */
  onReach: (index: number) => void
}

/** Resultados em destaque: a rolagem percorre uma linha de produção com uma estação por resultado. */
export function Highlights({ active, onReach }: HighlightsProps) {
  const locale = useLocale()
  const { highlights } = useContent().home
  const { items } = highlights
  // Sem isso, cada troca de estação ativa refaria o desenho inteiro.
  const stations = useMemo(() => stationsFor(items.map((item) => item.value)), [items])

  return (
    <section
      id="resultados"
      className="line"
      aria-labelledby="resultados-titulo"
      style={{ ['--count' as string]: items.length }}
    >
      <div className="line__stage">
        <div className="line__scene">
          <ProductionLine stations={stations} />
        </div>

        <div className="container line__content">
          <h2 id="resultados-titulo" className="line__title">
            {/* Uma frase por linha: quebrada no meio, a segunda perde a graça */}
            {highlights.title.split(/(?<=\.)\s+/).map((sentence, index) => (
              <Fragment key={sentence}>
                {index > 0 && ' '}
                <span>{sentence}</span>
              </Fragment>
            ))}
          </h2>
          <ul className="line__list">
            {items.map((item, index) => {
              const parts = splitValue(item.value)
              return (
                <li
                  key={index}
                  className="line__result"
                  data-active={active === null ? undefined : active === index}
                >
                  <p className="line__value">
                    <span className="visually-hidden">{item.value}</span>
                    {parts ? (
                      <span className="line__figure" aria-hidden="true">
                        {parts.prefix && <span className="line__prefix">{parts.prefix}</span>}
                        <span className="line__number">{parts.amount}</span>
                        {parts.unit && <span className="line__unit">{parts.unit}</span>}
                      </span>
                    ) : (
                      <span className="line__text" aria-hidden="true">
                        {item.value}
                      </span>
                    )}
                  </p>
                  <p className="line__label">{item.label}</p>
                  {item.projectSlug ? (
                    <Link
                      to={projectPath(locale, item.projectSlug)}
                      className="line__link"
                      onFocus={(event) => {
                        // Só com foco de teclado: um clique não pode mover a página.
                        if (event.currentTarget.matches(':focus-visible')) onReach(index)
                      }}
                    >
                      <LinkText text={item.context} />
                    </Link>
                  ) : (
                    <p className="muted">{item.context}</p>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="line__steps" aria-hidden="true">
            {items.map((_, index) => (
              <span key={index} data-active={active === index} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
