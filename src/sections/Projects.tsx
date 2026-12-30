import { useState, type ReactNode } from 'react'
import type { SectionProps } from './SectionProps'
import { ProjectPreview, ProjectRow } from '../components/ProjectRow'
import type { Project } from '../content/schema'
import { useContent } from '../i18n/LocaleContext'
import './Projects.css'

export function Projects({ titleAs: Title = 'h2' }: SectionProps) {
  const { home, projects } = useContent()
  const featured = projects.items.filter((project) => project.featured)
  const others = projects.items.filter((project) => !project.featured)

  // Sob um h1 os subtítulos descem um nível a menos, para a hierarquia não pular o h2.
  const [Sub, featuredLevel, otherLevel] =
    Title === 'h1' ? (['h2', 'h2', 'h3'] as const) : (['h3', 'h3', 'h4'] as const)

  return (
    <section id="projetos" className="projects" aria-labelledby="projetos-titulo">
      <ProjectSheet projects={featured} headingLevel={featuredLevel} first>
        <header className="projects__header">
          <Title id="projetos-titulo" className="projects__title">
            {home.projects.title}
          </Title>
          <p className="projects__intro">{home.projects.intro}</p>
        </header>
      </ProjectSheet>
      {others.length > 0 && (
        <ProjectSheet projects={others} headingLevel={otherLevel}>
          <Sub className="projects__subtitle">{home.projects.moreTitle}</Sub>
        </ProjectSheet>
      )}
    </section>
  )
}

interface ProjectSheetProps {
  projects: Project[]
  headingLevel: 'h2' | 'h3' | 'h4'
  first?: boolean
  /** O título da folha. */
  children: ReactNode
}

/** Uma folha da lista: o título e a ficha do projeto em foco de um lado, os nomes do outro. */
function ProjectSheet({ projects, headingLevel, first = false, children }: ProjectSheetProps) {
  const [activeSlug, setActiveSlug] = useState(projects[0]?.slug)
  const active = projects.find((project) => project.slug === activeSlug) ?? projects[0]

  return (
    <div className={first ? 'sheet sheet--first' : 'sheet projects__others'}>
      <div className="container projects__layout">
        <div className="projects__identity">
          {children}
          {active && <ProjectPreview project={active} />}
        </div>
        <ul className="projects__list">
          {projects.map((project) => (
            <li key={project.slug}>
              <ProjectRow
                project={project}
                headingLevel={headingLevel}
                active={project === active}
                onActivate={() => setActiveSlug(project.slug)}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
