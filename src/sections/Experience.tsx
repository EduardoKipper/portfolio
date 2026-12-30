import type { SectionProps } from './SectionProps'
import { PaperPattern } from '../components/PaperCut'
import { useContent } from '../i18n/LocaleContext'
import { DESK, deskMarks } from './experienceDesk'
import { techIcon } from '../lib/techIcons'
import './story/pencil.css'
import './Experience.css'

export function Experience({ titleAs: Title = 'h2' }: SectionProps) {
  const { experience } = useContent().home

  const [Role, Detail] = Title === 'h1' ? (['h2', 'h3'] as const) : (['h3', 'h4'] as const)

  // O título divide a folha com o primeiro cargo: a mesa pousa na régua dele.
  const header = (
    <div className="experience__header">
      <Title id="experiencia-titulo" className="experience__title">
        {experience.title}
      </Title>
      <svg
        className="experience__desk pencil"
        viewBox={`0 0 ${DESK.width} ${DESK.height}`}
        aria-hidden="true"
        focusable="false"
      >
        <PaperPattern id="mesa-papel" tile={450} />
        <polygon points="70,64 566,8 604,290 34,290" fill="url(#mesa-papel)" />
        {deskMarks.map((mark, index) => (
          <path key={index} className={mark.name} d={mark.d} />
        ))}
      </svg>
    </div>
  )

  return (
    <section
      id="experiencia"
      className="experience sheets__group"
      aria-labelledby="experiencia-titulo"
    >
      {experience.items.map((item, index) => (
        <div
          key={`${item.company}-${item.role}`}
          className={`sheet ${index ? '' : 'sheet--first'}`.trimEnd()}
        >
          <div className="container experience__sheet">
            {index === 0 && header}
            {/* O cargo vem primeiro no HTML (leitor de tela e celular); no desktop a grade põe
                  período e empresa à esquerda. */}
            <article className="job">
              <Role className="job__role">{item.role}</Role>
              <div className="job__facts">
                <p className="job__period">{item.period}</p>
                <p className="job__company">{item.company}</p>
              </div>
              <div className="job__body">
                <p className="lead">{item.summary}</p>
                <div className="stack-2">
                  <Detail className="job__label">{item.highlightsTitle}</Detail>
                  <ul className="job__highlights">
                    {item.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </div>
                {item.tools.length > 0 && (
                  <div className="stack-2">
                    <Detail className="job__label">{item.toolsTitle}</Detail>
                    <ul className="job__tools">
                      {item.tools.map((tool) => {
                        const Icon = techIcon(tool)
                        return (
                          <li key={tool}>
                            {Icon && (
                              <Icon
                                size="2rem"
                                className="icon sketch-icon"
                                aria-hidden
                                focusable={false}
                              />
                            )}
                            {tool}
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </article>
          </div>
        </div>
      ))}
    </section>
  )
}
