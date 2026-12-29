import { FaArrowRight } from 'react-icons/fa6'
import { Link } from 'react-router'
import type { Project } from '../content/schema'
import { useContent, useLocale } from '../i18n/LocaleContext'
import { projectPath } from '../i18n/locales'
import { iconProps } from '../lib/iconProps'
import { PageLink } from './PageLink'
import { ProjectResult } from './ProjectRow'
import './ProjectKeys.css'

/** Dó, ré e mi: com três teclas brancas, as duas pretas caem no lugar certo. */
const MAX_KEYS = 3

/** Uma tecla branca por projeto. O nome é o único link e a área clicável é a tecla inteira. */
function ProjectKey({ project }: { project: Project }) {
  const locale = useLocale()
  const result = project.results[0]

  return (
    <li className="project-key scene-light">
      <h3 className="project-key__title">
        <Link to={projectPath(locale, project.slug)} className="project-key__link">
          {project.title}
        </Link>
      </h3>
      {result ? (
        <>
          <ProjectResult value={result.value} />
          <p className="project-key__label">{result.label}</p>
        </>
      ) : (
        <p className="project-key__label">{project.summary}</p>
      )}
    </li>
  )
}

/**
 * Projetos em destaque como o teclado de um piano, na base da capa: o recrutador vê os
 * projetos e os resultados sem rolar a página. A última tecla leva à lista completa.
 */
export function ProjectKeys() {
  const { home, projects } = useContent()
  const { projectsLabel, primaryAction } = home.hero
  const featured = projects.items.filter((project) => project.featured).slice(0, MAX_KEYS)

  return (
    <div className="project-keys">
      <h2 className="visually-hidden">{projectsLabel}</h2>
      <ul className="project-keys__list">
        {featured.map((project) => (
          <ProjectKey key={project.slug} project={project} />
        ))}
        <li className="project-key project-key--all scene-light">
          <PageLink anchor={primaryAction.anchor} className="project-key__link">
            {primaryAction.label}
            <FaArrowRight {...iconProps} />
          </PageLink>
        </li>
      </ul>
    </div>
  )
}
