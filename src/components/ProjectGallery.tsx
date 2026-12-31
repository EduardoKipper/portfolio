import { useEffect, useRef, useState, type MouseEvent } from 'react'
import type { Project } from '../content/schema'
import { assetUrl } from '../lib/assetUrl'
import { PencilIcon } from './PencilIcon'
import './ProjectGallery.css'

type Screen = NonNullable<Project['gallery']>[number]

interface ProjectGalleryProps {
  title: string
  /** Texto do botão que fecha a imagem aberta. */
  closeLabel: string
  items: Screen[]
}

const isUpright = ({ width, height }: Screen) => height > width || undefined

/**
 * Telas do projeto. Cada uma abre grande por cima da página, porque aqui o texto delas fica
 * pequeno. Sem JavaScript, ou ao abrir em outra aba, o link leva à imagem.
 */
export function ProjectGallery({ title, closeLabel, items }: ProjectGalleryProps) {
  const [opened, setOpened] = useState<Screen | null>(null)

  function onOpen(event: MouseEvent, item: Screen) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    setOpened(item)
  }

  return (
    <>
      <section className="container project-gallery" aria-labelledby="telas">
        <h2 id="telas">{title}</h2>
        <ul className="project-gallery__list">
          {items.map((item) => (
            <li key={item.src} data-upright={isUpright(item)}>
              <figure>
                <a
                  href={assetUrl(item.src)}
                  aria-haspopup="dialog"
                  onClick={(event) => onOpen(event, item)}
                >
                  <img
                    src={assetUrl(item.src)}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    loading="lazy"
                  />
                </a>
                <figcaption>{item.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>
      <ScreenViewer screen={opened} closeLabel={closeLabel} onClose={() => setOpened(null)} />
    </>
  )
}

interface ScreenViewerProps {
  screen: Screen | null
  closeLabel: string
  onClose: () => void
}

/** A tela aberta. O <dialog> nativo prende o foco, fecha com Esc e devolve o foco à miniatura. */
function ScreenViewer({ screen, closeLabel, onClose }: ScreenViewerProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (screen && !dialog.open) dialog.showModal()
    if (!screen && dialog.open) dialog.close()
  }, [screen])

  // Um clique fora da imagem também fecha.
  function onClick({ target }: MouseEvent) {
    if (target instanceof Element && !target.closest('img, p')) onClose()
  }

  return (
    <dialog
      ref={ref}
      className="screen-viewer"
      aria-label={screen?.caption}
      onClose={onClose}
      onClick={onClick}
    >
      {screen && (
        <>
          <div className="screen-viewer__bar">
            <p>{screen.caption}</p>
            <button type="button" className="button button--solid">
              <PencilIcon name="close" />
              {closeLabel}
            </button>
          </div>
          <div className="screen-viewer__stage">
            <img
              src={assetUrl(screen.src)}
              alt={screen.alt}
              width={screen.width}
              height={screen.height}
              data-upright={isUpright(screen)}
            />
          </div>
        </>
      )}
    </dialog>
  )
}
