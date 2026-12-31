import { useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { IconType } from 'react-icons'
import { FaCube } from 'react-icons/fa6'
import { Link } from 'react-router'
import type { SectionProps } from './SectionProps'
import { PencilIcon } from '../components/PencilIcon'
import { useContent, useLocale } from '../i18n/LocaleContext'
import { projectPath } from '../i18n/locales'
import { iconProps } from '../lib/iconProps'
import { projectTechnologies, techIcon, techKey } from '../lib/techIcons'
import './Skills.css'

/** Ícone da habilidade; um nome novo no painel, ainda sem ícone próprio, usa o genérico. */
const skillIcon = (name: string): IconType => techIcon(name) ?? FaCube

/** Logos em que a hachura aberta se mistura com as letras ou os recortes. */
const DENSE = new Set(['next.js', 'typescript', 'javascript', 'css', 'docker', 'html', 'seo'])

/** Riscos paralelos num quadrado de lado 1, com distância e começo irregulares. */
function strokes(count: number): string {
  return Array.from({ length: count }, (_, index) => {
    const sum = (2 * (index + 0.5 + (((index * 7) % 5) - 2) * 0.09)) / count
    const [from, to] = [Math.max(0, sum - 1), Math.min(1, sum)]
    const slip = ((index * 3) % 4) * 0.006
    return `M${(from + slip).toFixed(3)} ${(sum - from).toFixed(3)}L${to.toFixed(3)} ${(sum - to + slip).toFixed(3)}`
  }).join('')
}

/** Pinturas dos logos: grafite fechado para os miúdos, laranja de risco fino para o da ficha. */
const PAINTS = [
  { id: 'hachura-densa', color: 'var(--ink)', rub: 0.42, d: strokes(18), width: 0.04 },
  { id: 'hachura-ficha', color: 'var(--orange)', rub: 0.34, d: strokes(38), width: 0.02 },
]

/** Posição na grade. O mesmo nome aparece em mais de um grupo, então o nome não basta. */
interface Slot {
  group: number
  item: number
}

/**
 * Índice do espaço mais próximo na linha de cima (-1) ou de baixo (1), pela posição na tela: o
 * número de colunas muda com a largura. Sem linha nessa direção, fica onde está.
 */
function verticalNeighbor(options: HTMLElement[], index: number, direction: 1 | -1): number {
  const rects = options.map((option) => option.getBoundingClientRect())
  const current = rects[index]
  // Sem layout (jsdom), anda um por vez.
  if (!current.height) return index + direction

  // Folga de meia altura: espaços da mesma linha podem estar deslocados por uma animação.
  const slack = current.height / 2
  const ahead = rects
    .map((rect, position) => ({
      position,
      rows: (rect.top - current.top) * direction,
      columns: Math.abs(rect.left - current.left),
    }))
    .filter(({ rows }) => rows > slack)
  if (ahead.length === 0) return index

  const nearestRow = Math.min(...ahead.map(({ rows }) => rows))
  return ahead
    .filter(({ rows }) => rows < nearestRow + slack)
    .reduce((best, option) => (option.columns < best.columns ? option : best)).position
}

/** Habilidades como um inventário: uma grade de ícones e o detalhe do item escolhido. */
export function Skills({ titleAs: Title = 'h2' }: SectionProps) {
  const locale = useLocale()
  const { home, projects } = useContent()
  const { skills } = home
  const [chosen, setChosen] = useState<Slot | null>(null)

  const projectsUsing = (name: string) =>
    projects.items.filter((project) =>
      projectTechnologies(project).some((technology) => techKey(technology) === techKey(name)),
    )

  // Antes da escolha, o primeiro item com projetos: o painel nunca nasce vazio.
  const slots = skills.groups.flatMap((group, groupIndex) =>
    group.items.map((name, item) => ({ group: groupIndex, item, name })),
  )
  const selected =
    slots.find((slot) => slot.group === chosen?.group && slot.item === chosen.item) ??
    slots.find((slot) => projectsUsing(slot.name).length > 0) ??
    slots[0]

  /*
   * As setas movem o foco e já selecionam. Entrar no grupo com Tab não seleciona: senão, passar
   * pelos outros grupos até os links do painel trocaria o item que a pessoa escolheu.
   */
  function handleKeyDown(event: KeyboardEvent<HTMLElement>, slot: Slot) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const listbox = event.currentTarget.parentElement!
    const options = [...listbox.querySelectorAll<HTMLElement>('[role="option"]')]

    let target: number
    switch (event.key) {
      case 'ArrowRight':
        target = slot.item + 1
        break
      case 'ArrowLeft':
        target = slot.item - 1
        break
      case 'ArrowDown':
        target = verticalNeighbor(options, slot.item, 1)
        break
      case 'ArrowUp':
        target = verticalNeighbor(options, slot.item, -1)
        break
      case 'Home':
        target = 0
        break
      case 'End':
        target = options.length - 1
        break
      case 'Enter':
      case ' ':
        target = slot.item
        break
      default:
        return
    }

    event.preventDefault()
    target = Math.max(0, Math.min(target, options.length - 1))
    options[target].focus()
    setChosen({ group: slot.group, item: target })
  }

  return (
    <section id="competencias" className="section" aria-labelledby="competencias-titulo">
      <div className="container stack-6">
        <Title id="competencias-titulo" className="skills__title">
          {skills.title}
        </Title>
        <svg className="skills__paints" aria-hidden="true" focusable="false">
          <defs>
            {PAINTS.map(({ id, color, rub, d, width }) => (
              <pattern
                key={id}
                id={id}
                width="1"
                height="1"
                patternContentUnits="objectBoundingBox"
              >
                <rect width="1" height="1" fill={color} opacity={rub} />
                <path d={d} fill="none" stroke={color} strokeWidth={width} />
              </pattern>
            ))}
          </defs>
        </svg>
        <div className="skills">
          <div className="skills__groups">
            {skills.groups.map((group, groupIndex) => {
              const titleId = `competencias-grupo-${groupIndex}`
              const tabStop = selected?.group === groupIndex ? selected.item : 0
              return (
                <div key={group.title} className="skill-group">
                  <h3 id={titleId} className="skill-group__title">
                    {group.title}
                  </h3>
                  <div
                    role="listbox"
                    aria-labelledby={titleId}
                    aria-orientation="horizontal"
                    className="skill-group__grid"
                  >
                    {group.items.map((name, item) => {
                      const Icon = skillIcon(name)
                      const slot = { group: groupIndex, item }
                      return (
                        <div
                          key={name}
                          role="option"
                          aria-selected={selected?.group === groupIndex && selected.item === item}
                          tabIndex={item === tabStop ? 0 : -1}
                          className="skill-slot"
                          // Seis colunas no desktop: a sequência recomeça a cada linha.
                          style={{ '--slot-step': item % 6 } as CSSProperties}
                          translate="no"
                          onClick={() => setChosen(slot)}
                          onKeyDown={(event) => handleKeyDown(event, slot)}
                        >
                          <Icon
                            {...iconProps}
                            size="2.5rem"
                            className={`icon sketch-icon skill-slot__icon ${DENSE.has(techKey(name)) ? 'skill-slot__icon--dense' : ''}`.trimEnd()}
                          />
                          <span className="skill-slot__name">{name}</span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
          {selected && (
            <SkillDetail
              // Remonta a cada troca só o miolo animado; a região aria-live continua a mesma.
              slotKey={`${selected.group}-${selected.item}`}
              name={selected.name}
              icon={skillIcon(selected.name)}
              category={skills.groups[selected.group].title}
              usedIn={projectsUsing(selected.name).map(({ slug, title }) => ({
                title,
                path: projectPath(locale, slug),
              }))}
            />
          )}
        </div>
      </div>
    </section>
  )
}

interface SkillDetailProps {
  slotKey: string
  name: string
  icon: IconType
  category: string
  usedIn: { title: string; path: string }[]
}

/** Painel do item escolhido. No celular vira uma barra compacta presa ao rodapé da seção. */
function SkillDetail({ slotKey, name, icon: Icon, category, usedIn }: SkillDetailProps) {
  const { skills } = useContent().home

  return (
    <div className="skill-detail">
      <div className="skill-detail__live" aria-live="polite" aria-atomic="true">
        <div key={slotKey} className="skill-detail__item">
          <div className="skill-detail__frame">
            <Icon {...iconProps} size="7rem" className="icon sketch-icon skill-detail__icon" />
          </div>
          <div className="skill-detail__heading">
            <p className="skill-detail__name" translate="no">
              {name}
            </p>
            <p className="skill-detail__group">{category}</p>
          </div>
          {usedIn.length > 0 && (
            <div className="skill-detail__used">
              <p id="competencias-usado-em" className="skill-detail__used-title">
                {skills.usedIn}
              </p>
              <ul aria-labelledby="competencias-usado-em" className="skill-detail__projects">
                {usedIn.map((project) => (
                  <li key={project.path}>
                    <Link to={project.path} className="skill-detail__link">
                      {project.title}
                      <PencilIcon name="arrow-right" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <p className="skill-detail__hint">{skills.hint}</p>
    </div>
  )
}
