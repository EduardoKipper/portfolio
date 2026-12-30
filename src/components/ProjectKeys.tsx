import { Link } from 'react-router'
import type { Project } from '../content/schema'
import { useContent, useLocale } from '../i18n/LocaleContext'
import { projectPath } from '../i18n/locales'
import { Drawing, KeyPieces, Piece, WhiteKey } from './keyDrawing'
import { useKeyId } from './keyId'
import { felt, projectBlack, rail } from './keyShapes'
import { PageLink } from './PageLink'
import { PencilIcon } from './PencilIcon'
import { ProjectResult } from './ProjectRow'
import './ProjectKeys.css'

/** Dó, ré e mi: com três teclas brancas, as duas pretas caem no lugar certo. */
const MAX_KEYS = 3

interface KeyProps {
  /** Prefixo das peças do desenho. */
  id: string
  index: number
}

/** Tecla preta na divisa com a branca anterior. Só desenho: o clique passa para a tecla branca. */
function BlackKey({ id }: { id: string }) {
  return (
    <Drawing className="project-key__black">
      <use href={`#${id}s`} width="100%" height="100%" />
      <use href={`#${id}b`} width="100%" height="100%" />
    </Drawing>
  )
}

/** Uma tecla branca por projeto. O nome é o único link e a área clicável é a tecla inteira. */
function ProjectKey({ project, id, index }: KeyProps & { project: Project }) {
  const locale = useLocale()
  const result = project.results[0]

  return (
    <li className="project-key">
      <div className="project-key__face">
        <WhiteKey id={id} index={index} start />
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
      </div>
      {index > 0 && <BlackKey id={id} />}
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
  const id = useKeyId()
  const featured = projects.items.filter((project) => project.featured).slice(0, MAX_KEYS)

  return (
    <div className="project-keys">
      <h2 className="visually-hidden">{projectsLabel}</h2>
      <KeyPieces id={id}>
        <Piece
          id={`${id}b`}
          width={projectBlack.width}
          height={projectBlack.height}
          marks={projectBlack.marks}
        />
        <Piece
          id={`${id}s`}
          width={projectBlack.width}
          height={projectBlack.height}
          marks={projectBlack.shadow}
        />
        <Piece id={`${id}f`} width={1200} height={8} marks={felt} />
        <Piece id={`${id}t`} width={1200} height={8} marks={rail} />
      </KeyPieces>
      <Drawing className="project-keys__felt">
        <use href={`#${id}f`} width="100%" height="8" />
      </Drawing>
      <ul className="project-keys__list">
        {featured.map((project, index) => (
          <ProjectKey key={project.slug} project={project} id={id} index={index} />
        ))}
        <li className="project-key project-key--all">
          <div className="project-key__face">
            <WhiteKey id={id} index={featured.length} start />
            <PageLink anchor={primaryAction.anchor} className="project-key__link">
              {primaryAction.label}
              <PencilIcon name="arrow-right" />
            </PageLink>
          </div>
        </li>
      </ul>
      <Drawing className="project-keys__slip">
        <rect className="project-keys__paper" width="100%" height="100%" />
        <use href={`#${id}t`} width="100%" height="8" />
      </Drawing>
    </div>
  )
}
