import { FaGithub } from 'react-icons/fa6'
import { Link, useParams } from 'react-router'
import { iconProps } from '../lib/iconProps'
import { techIcon } from '../lib/techIcons'
import { WhatsappIcon } from '../components/icons'
import { ProjectCover } from '../components/ProjectCover'
import { ProjectGallery } from '../components/ProjectGallery'
import { ProjectResult, SwipedName } from '../components/ProjectRow'
import { PageLink } from '../components/PageLink'
import { PencilIcon } from '../components/PencilIcon'
import type { Project } from '../content/schema'
import { findProject, format } from '../i18n/content'
import { useContent, useLocale } from '../i18n/LocaleContext'
import { projectPath } from '../i18n/locales'
import { useSheets } from '../sections/useSheets'
import { NotFoundPage } from './NotFoundPage'
import './ProjectPage.css'

function TechList({ items }: { items: string[] }) {
  return (
    <ul className="tag-list">
      {items.map((tech) => {
        const Icon = techIcon(tech)
        return (
          <li key={tech} className="tag tag--icon" translate="no">
            {Icon && <Icon {...iconProps} size="1.125rem" />}
            {tech}
          </li>
        )
      })}
    </ul>
  )
}

export function ProjectPage() {
  const { slug } = useParams()
  const project = findProject(useLocale(), slug)

  // A key remonta as folhas a cada projeto: as medidas são de outro texto.
  return project ? <ProjectSheets key={project.slug} project={project} /> : <NotFoundPage />
}

/**
 * As folhas: a abertura com os resultados, a imagem principal, o texto com a ficha ao lado, as
 * telas e o convite no fim.
 */
function ProjectSheets({ project }: { project: Project }) {
  const ref = useSheets()
  const locale = useLocale()
  const { site, home, projects } = useContent()

  const labels = site.project
  const index = projects.items.indexOf(project)
  const next = projects.items[(index + 1) % projects.items.length]
  const hasLinks = Boolean(project.repositoryUrl || project.demoUrl)
  const hasResults = project.results.length > 0

  return (
    <article ref={ref} className="project-page sheets">
      <div className="sheet sheet--first">
        <header className="project-hero" data-results={hasResults}>
          <div className="container project-hero__layout">
            <PageLink anchor="projetos" className="project-hero__back">
              <PencilIcon name="arrow-left" />
              {labels.backToProjects}
            </PageLink>
            <div className="project-hero__main">
              <h1>{project.title}</h1>
              {hasResults && <p className="lead project-hero__summary">{project.summary}</p>}
            </div>
            {hasResults && (
              <ul className="project-hero__results">
                {project.results.map((result) => (
                  <li key={result.value}>
                    <ProjectResult value={result.value} />
                    <p className="project-hero__label">{result.label}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </header>
      </div>

      {project.cover && (
        <div className="sheet">
          <div className="container project-page__cover">
            <ProjectCover project={project} />
          </div>
        </div>
      )}

      <div className="sheet">
        <div className="container project-page__content">
          <div className="project-page__body">
            {!hasResults && <p className="lead project-page__summary">{project.summary}</p>}
            <section className="project-spec" aria-labelledby="ficha">
              <h2 id="ficha" className="project-spec__title">
                {labels.specTitle}
              </h2>
              <dl className="project-spec__list">
                <div>
                  <dt>{labels.areaTitle}</dt>
                  <dd>{project.category}</dd>
                </div>
                {project.teamSize && (
                  <div>
                    <dt>{labels.roleTitle}</dt>
                    <dd>{format(labels.teamSize, { count: project.teamSize })}</dd>
                  </div>
                )}
                <div>
                  <dt id="tecnologias">{labels.technologiesTitle}</dt>
                  <dd>
                    <TechList items={project.technologies} />
                  </dd>
                </div>
                {project.design && (
                  <div>
                    <dt>{labels.designTitle}</dt>
                    <dd className="project-spec__design">
                      {project.design.name}
                      <a href={project.design.url} className="button button--secondary">
                        <PencilIcon name="link" />
                        {labels.designCase}
                      </a>
                    </dd>
                  </div>
                )}
                {hasLinks && (
                  <div>
                    <dt id="links">{labels.linksTitle}</dt>
                    <dd className="project-spec__links">
                      {project.repositoryUrl && (
                        <a href={project.repositoryUrl} className="button button--secondary">
                          <FaGithub {...iconProps} className="icon sketch-icon" />
                          {labels.repository}
                        </a>
                      )}
                      {project.demoUrl && (
                        <a href={project.demoUrl} className="button button--solid">
                          <PencilIcon name="link" />
                          {labels.demo}
                        </a>
                      )}
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            <div className="project-story">
              {project.context && (
                <section aria-labelledby="contexto">
                  <h2 id="contexto">{labels.contextTitle}</h2>
                  <p>{project.context}</p>
                </section>
              )}
              <section aria-labelledby="contribuicao">
                <h2 id="contribuicao">{labels.roleTitle}</h2>
                <p>{project.role}</p>
              </section>
              <section aria-labelledby="solucao">
                <h2 id="solucao">{labels.solutionTitle}</h2>
                <p>{project.solution}</p>
              </section>
              {project.method && (
                <section aria-labelledby="metodo">
                  <h2 id="metodo">{project.method.title}</h2>
                  <p>{project.method.intro}</p>
                  <ol className="method">
                    {project.method.steps.map((step) => (
                      <li key={step.title} className="method__step">
                        <h3 className="heading-4">{step.title}</h3>
                        <p>{step.description}</p>
                      </li>
                    ))}
                  </ol>
                  {project.method.note && <p>{project.method.note}</p>}
                </section>
              )}
              <section aria-labelledby="resultados">
                <h2 id="resultados">{labels.resultsTitle}</h2>
                <p>{project.result}</p>
              </section>
              {project.process && project.process.length > 0 && (
                <section className="project-story__process" aria-labelledby="processo">
                  <h2 id="processo">{labels.processTitle}</h2>
                  <ol className="process">
                    {project.process.map((step) => (
                      <li key={step.title} className="process__step">
                        <div className="process__heading">
                          <h3 className="process__title">{step.title}</h3>
                          {step.period && <p className="meta">{step.period}</p>}
                        </div>
                        {step.description.split(/\n\s*\n/).map((paragraph) => (
                          <p key={paragraph}>{paragraph}</p>
                        ))}
                        {step.technologies && step.technologies.length > 0 && (
                          <TechList items={step.technologies} />
                        )}
                        {step.learned && (
                          <p className="process__learned">
                            <strong>{labels.learnedTitle}: </strong>
                            {step.learned}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          </div>
        </div>
      </div>

      {project.gallery && project.gallery.length > 0 && (
        <div className="sheet">
          <ProjectGallery
            title={labels.galleryTitle}
            closeLabel={labels.closeScreen}
            items={project.gallery}
          />
        </div>
      )}

      <div className="sheet">
        <div className="container project-page__end">
          <section className="project-contact" aria-labelledby="projeto-conversa">
            <div className="project-contact__text">
              <h2 id="projeto-conversa">{home.contact.title}</h2>
              <p className="muted">{home.contact.text}</p>
            </div>
            <div className="project-contact__actions">
              <a href={home.contact.whatsapp.url} className="button button--primary button--large">
                <WhatsappIcon />
                {home.contact.whatsapp.label}
              </a>
              <a
                href={`mailto:${home.contact.email}`}
                className="button button--secondary button--large"
              >
                <PencilIcon name="mail" />
                {home.contact.emailLabel}
              </a>
            </div>
          </section>

          {next && next !== project && (
            <nav className="project-next" aria-label={labels.nextProject}>
              <Link to={projectPath(locale, next.slug)} className="project-next__link">
                <SwipedName>{next.title}</SwipedName>
                <PencilIcon name="arrow-right" className="project-next__arrow" />
              </Link>
              <p className="project-next__label">{labels.nextProject}</p>
            </nav>
          )}
        </div>
      </div>
    </article>
  )
}
